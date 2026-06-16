import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUser, generateOrderNumber } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { sendNewOrderNotification } from "@/lib/notifications";
import { createAuditLog } from "@/lib/audit";

const reorderSchema = z.object({
  orderId: z.number().int().positive("رقم الطلب غير صالح"),
});

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const { orderId } = parsed.data;

    const sourceOrder = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: { include: { product: true } } },
    });

    if (!sourceOrder || sourceOrder.userId !== user.id) {
      return notFoundResponse("Order not found");
    }

    let subtotal = 0;
    const orderItems: Array<{ productId: number; quantity: number; price: number; total: number }> = [];

    for (const item of sourceOrder.items) {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product || !product.isActive) continue;
      if (product.stock < item.quantity) continue;

      const price = user.customerType === "B2B" && user.isApprovedB2B && product.wholesalePrice
        ? product.wholesalePrice
        : product.price;

      const total = price * item.quantity;
      subtotal += total;
      orderItems.push({ productId: item.productId, quantity: item.quantity, price, total });
    }

    if (orderItems.length === 0) {
      return errorResponse("No items available for reorder", "NO_ITEMS_AVAILABLE");
    }

    const order = await prisma.$transaction(async (tx) => {
      for (const item of orderItems) {
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          totalAmount: subtotal,
          subtotal,
          discountAmount: 0,
          deliveryFee: 0,
          paymentMethod: sourceOrder.paymentMethod,
          addressToShip: sourceOrder.addressToShip,
          userId: user.id,
          status: "PENDING",
          paymentStatus: "UNPAID",
          items: { create: orderItems },
          statusHistory: { create: { status: "PENDING", note: "Reordered from #" + sourceOrder.orderNumber } },
        },
        include: { items: { include: { product: true } } },
      });
    });

    await sendNewOrderNotification(order.id);
    await createAuditLog("ORDER_REORDERED", "Order", String(order.id), user.id, { sourceOrderId: orderId }, { orderNumber: order.orderNumber });

    return successResponse({ order }, "تم إعادة الطلب", 201);
  } catch (error) {
    console.error("Reorder error:", error);
    return errorResponse("Failed to reorder");
  }
}
