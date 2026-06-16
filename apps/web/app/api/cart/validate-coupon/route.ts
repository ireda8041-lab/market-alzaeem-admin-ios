import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";

const validateCouponSchema = z.object({
  code: z.string().min(1, "كود الكوبون مطلوب").trim().toUpperCase(),
});

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const parsed = validateCouponSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const { code } = parsed.data;

    const coupon = await prisma.coupon.findUnique({ where: { code } });
    if (!coupon) return errorResponse("Invalid coupon code");
    if (!coupon.isActive) return errorResponse("This coupon is no longer active");
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) return errorResponse("This coupon has expired");
    if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) return errorResponse("This coupon has reached its usage limit");

    if (coupon.maxUsesPerUser) {
      const userUsageCount = await prisma.order.count({
        where: { userId: user.id, couponId: coupon.id, status: { notIn: ["CANCELLED", "REJECTED"] } },
      });
      if (userUsageCount >= coupon.maxUsesPerUser) return errorResponse("You have already used this coupon maximum times");
    }

    const cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: { items: { include: { product: true } } },
    });

    const cartTotal = cart?.items.reduce((sum, item) => {
      const price = item.product.wholesalePrice && user.isApprovedB2B ? item.product.wholesalePrice : item.product.price;
      return sum + price * item.quantity;
    }, 0) || 0;

    if (coupon.minOrderAmount && cartTotal < coupon.minOrderAmount) {
      return errorResponse(`Minimum order amount of ${coupon.minOrderAmount} is required`);
    }

    let discountAmount = 0;
    if (coupon.discountType === "PERCENTAGE") {
      discountAmount = cartTotal * (coupon.discountValue / 100);
      if (coupon.maxDiscount) discountAmount = Math.min(discountAmount, coupon.maxDiscount);
    } else {
      discountAmount = coupon.discountValue;
    }
    discountAmount = Math.min(discountAmount, cartTotal);

    return successResponse({
      coupon: { id: coupon.id, code: coupon.code, discountType: coupon.discountType, discountValue: coupon.discountValue, maxDiscount: coupon.maxDiscount },
      discountAmount,
      cartTotal,
      finalTotal: cartTotal - discountAmount,
    });
  } catch (error) {
    console.error("Coupon validation error:", error);
    return errorResponse("Failed to validate coupon");
  }
}
