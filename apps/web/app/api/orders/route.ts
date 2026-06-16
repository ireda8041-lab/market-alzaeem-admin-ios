import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, generateOrderNumber } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse, serverErrorResponse } from "@/lib/api-response";
import { checkoutSchema } from "@/lib/validations";
import { sendNewOrderNotification } from "@/lib/notifications";
import { sendOrderConfirmationEmail } from "@/lib/email";
import { createAuditLog } from "@/lib/audit";
import { getOrCreateWallet } from "@/lib/loyalty";
import { createPaymentIntent } from "@/lib/services/payment-service";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const rl = await rateLimit(request, { windowMs: 60 * 1000, maxRequests: 10 });
  if (!rl.allowed) {
    return serverErrorResponse("محاولات كثيرة جداً. حاول بعد دقيقة.");
  }

  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = checkoutSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { addressId, paymentMethod, customerNote, couponCode, branchId, deliveryZoneId } = validation.data;

    const cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: { product: true },
        },
      },
    });

    if (!cart || cart.items.length === 0) {
      return errorResponse("Cart is empty", "EMPTY_CART");
    }

    const address = await prisma.address.findUnique({ where: { id: addressId } });
    if (!address || address.userId !== user.id) {
      return notFoundResponse("Address not found");
    }

    const b2bProfile = user.customerType === "B2B" && user.isApprovedB2B
      ? await prisma.b2BProfile.findUnique({ where: { userId: user.id } })
      : null;

    for (const item of cart.items) {
      if (!item.product.isActive) {
        return errorResponse(`${item.product.name} is no longer available`, "PRODUCT_UNAVAILABLE");
      }
      if (item.product.stock < item.quantity) {
        return errorResponse(`${item.product.name} has insufficient stock`, "INSUFFICIENT_STOCK");
      }
    }

    if (b2bProfile && b2bProfile.minOrderAmount > 0) {
      const rawSubtotal = cart.items.reduce((sum, i) => {
        const price = i.product.wholesalePrice || i.product.price;
        return sum + price * i.quantity;
      }, 0);
      if (rawSubtotal < b2bProfile.minOrderAmount) {
        return errorResponse(`Minimum order amount is ${b2bProfile.minOrderAmount}`, "MIN_ORDER_NOT_MET");
      }
    }

    let couponDiscount = 0;
    let coupon = null;

    if (couponCode) {
      coupon = await prisma.coupon.findUnique({ where: { code: couponCode } });
      if (!coupon || !coupon.isActive) {
        return errorResponse("Invalid coupon", "INVALID_COUPON");
      }
      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        return errorResponse("Coupon usage limit reached", "COUPON_LIMIT");
      }
      if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
        return errorResponse("Coupon has expired", "COUPON_EXPIRED");
      }
      if (coupon.minOrderAmount) {
        const rawSubtotal = cart.items.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
        if (rawSubtotal < coupon.minOrderAmount) {
          return errorResponse(`Minimum order amount for coupon is ${coupon.minOrderAmount}`, "MIN_ORDER_NOT_MET");
        }
      }
      if (coupon.maxUsesPerUser) {
        const userUsageCount = await prisma.order.count({
          where: { userId: user.id, couponId: coupon.id },
        });
        if (userUsageCount >= coupon.maxUsesPerUser) {
          return errorResponse("You have reached the usage limit for this coupon", "COUPON_USER_LIMIT");
        }
      }
    }

    let subtotal = 0;
    const orderItems: Array<{ productId: number; quantity: number; price: number; total: number }> = [];

    for (const item of cart.items) {
      const isB2BPrice = user.customerType === "B2B" && user.isApprovedB2B && !!item.product.wholesalePrice;
      let price = isB2BPrice ? item.product.wholesalePrice! : item.product.price;

      if (b2bProfile?.customDiscount && b2bProfile.customDiscount > 0) {
        price = price * (1 - b2bProfile.customDiscount / 100);
      }

      const total = price * item.quantity;
      subtotal += total;

      orderItems.push({
        productId: item.product.id,
        quantity: item.quantity,
        price,
        total,
      });
    }

    if (coupon) {
      if (coupon.discountType === "PERCENTAGE") {
        couponDiscount = subtotal * (coupon.discountValue / 100);
        if (coupon.maxDiscount) {
          couponDiscount = Math.min(couponDiscount, coupon.maxDiscount);
        }
      } else {
        couponDiscount = Math.min(coupon.discountValue, subtotal);
      }
    }

    let taxAmount = 0;
    const rawTaxSetting = await prisma.setting.findUnique({ where: { key: "taxPercentage" } });
    const taxPercentage = Number(rawTaxSetting?.value) || 0;
    if (taxPercentage > 0) {
      taxAmount = (subtotal - couponDiscount) * (taxPercentage / 100);
    }

    let deliveryFee = 0;
    if (deliveryZoneId) {
      const zone = await prisma.deliveryZone.findUnique({ where: { id: deliveryZoneId } });
      if (zone?.isActive && subtotal >= zone.minOrder) {
        deliveryFee = zone.deliveryFee;
      }
    }
    const totalAmount = subtotal - couponDiscount + taxAmount + deliveryFee;

    let paymentUrl: string | undefined;

    const order = await prisma.$transaction(async (tx) => {
      await Promise.all(cart.items.map((item) =>
        tx.product.update({
          where: { id: item.product.id },
          data: { stock: { decrement: item.quantity } },
        })
      ));

      if (branchId) {
        const branchInventories = await tx.inventoryItem.findMany({
          where: {
            productId: { in: cart.items.map((i) => i.product.id) },
            branchId,
          },
        });
        const invMap = new Map(branchInventories.map((i) => [i.productId, i]));
        await Promise.all(cart.items.map((item) => {
          const inv = invMap.get(item.product.id);
          if (inv) {
            return tx.inventoryItem.update({
              where: { id: inv.id },
              data: { quantity: { decrement: item.quantity }, reservedQty: { decrement: item.quantity } },
            });
          }
          return Promise.resolve();
        }));
      }

      const orderNumber = generateOrderNumber();

      let paymentStatus = "UNPAID";

      if (paymentMethod === "WALLET") {
        const wallet = await getOrCreateWallet(user.id);
        if (wallet.balance < totalAmount) {
          throw new Error("INSUFFICIENT_WALLET_BALANCE");
        }

        const newBalance = wallet.balance - totalAmount;
        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: newBalance },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: "MANUAL_ADJUSTMENT",
            amount: -totalAmount,
            points: 0,
            balanceAfter: newBalance,
            pointsAfter: wallet.points,
            description: `دفع للطلب #${orderNumber}`,
            reference: `ORDER_${orderNumber}`,
            referenceType: "ORDER",
          },
        });

        paymentStatus = "PAID";
      }

      const createdOrder = await tx.order.create({
        data: {
          orderNumber,
          totalAmount,
          subtotal,
          discountAmount: couponDiscount,
          taxAmount,
          deliveryFee,
          paymentMethod,
          addressToShip: address.fullAddress,
          customerNote,
          userId: user.id,
          branchId,
          deliveryZoneId,
          couponId: coupon?.id,
          status: "PENDING",
          paymentStatus: paymentStatus as any,
          items: {
            create: orderItems,
          },
          statusHistory: {
            create: {
              status: "PENDING",
              note: paymentMethod === "WALLET" ? "تم الدفع عبر المحفظة" : "تم تقديم الطلب",
            },
          },
        },
        include: {
          items: { include: { product: true } },
          statusHistory: true,
        },
      });

      if (paymentStatus === "PAID") {
        await tx.payment.create({
          data: {
            orderId: createdOrder.id,
            amount: totalAmount,
            method: "WALLET",
            status: "PAID",
            transactionId: `wallet_${Date.now()}`,
          },
        });
      }

      if (coupon) {
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });

      return createdOrder;
    });

    if (paymentMethod === "CARD") {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
      const intent = await createPaymentIntent({
        amount: totalAmount,
        currency: "EGP",
        orderId: order.id,
        orderNumber: order.orderNumber,
        customerName: user.name,
        customerPhone: user.phone,
        customerEmail: user.email || undefined,
        description: `طلب #${order.orderNumber} - سوق الزعيم`,
        paymentMethod: "CARD",
        callbackUrl: `${appUrl}/api/payments/confirm?order_id=${order.id}`,
        cancelUrl: `${appUrl}/orders/${order.id}`,
      });

      if (intent.success && intent.redirectUrl) {
        paymentUrl = intent.redirectUrl;
      }
    }

    await sendNewOrderNotification(order.id);

    if (user.email) {
      sendOrderConfirmationEmail(user.email, order.orderNumber, totalAmount);
    }

    await createAuditLog(
      "ORDER_CREATED",
      "Order",
      String(order.id),
      user.id,
      null,
      { orderNumber: order.orderNumber, totalAmount, paymentMethod }
    );

    return successResponse({ order, paymentUrl }, paymentMethod === "WALLET" ? "تم تقديم الطلب وخصم المبلغ من المحفظة" : "تم تقديم الطلب بنجاح", 201);
  } catch (error: any) {
    console.error("Order creation error:", error);
    if (error.message === "INSUFFICIENT_WALLET_BALANCE") {
      return errorResponse("رصيد المحفظة غير كافٍ لدفع قيمة الطلب", "INSUFFICIENT_BALANCE");
    }
    return errorResponse("فشل إنشاء الطلب");
  }
}
