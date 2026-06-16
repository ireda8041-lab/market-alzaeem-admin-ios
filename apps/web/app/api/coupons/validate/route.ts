import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { validateAndApplyCoupon } from "@/lib/coupon";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { code, orderTotal, productIds, categoryIds } = await request.json();

    if (!code?.trim()) return errorResponse("كود الخصم مطلوب");
    if (!orderTotal || orderTotal <= 0) return errorResponse("قيمة الطلب غير صحيحة");

    // Check if user has any previous orders
    const orderCount = await prisma.order.count({ where: { userId: user.id } });
    const isFirstOrder = orderCount === 0;

    const result = await validateAndApplyCoupon({
      code,
      userId: user.id,
      orderTotal,
      productIds: productIds || [],
      categoryIds: categoryIds || [],
      isFirstOrder,
      isB2B: user.customerType === "B2B",
    });

    if (!result.valid) {
      return successResponse({ valid: false, error: result.error });
    }

    return successResponse({
      valid: true,
      discount: result.discount,
      finalTotal: result.finalTotal,
      coupon: result.coupon,
    });
  } catch (error) {
    console.error("Coupon validation error:", error);
    return errorResponse("فشل التحقق من كود الخصم");
  }
}