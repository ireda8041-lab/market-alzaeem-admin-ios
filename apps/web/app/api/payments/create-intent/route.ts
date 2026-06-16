import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse, serverErrorResponse } from "@/lib/api-response";
import { createPaymentIntent, createWalletPayment } from "@/lib/services/payment-service";
import { rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const createIntentSchema = z.object({
  amount: z.number().min(0.001, "المبلغ مطلوب"),
  currency: z.string().default("KWD"),
  paymentMethod: z.enum(["CARD", "COD", "WALLET", "BANK_TRANSFER"]),
  orderId: z.number().int().min(1, "رقم الطلب مطلوب"),
  callbackUrl: z.string().optional(),
  cancelUrl: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const rl = await rateLimit(request, { windowMs: 60 * 1000, maxRequests: 20 });
  if (!rl.allowed) {
    return serverErrorResponse("محاولات كثيرة جداً. حاول بعد دقيقة.");
  }

  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse("يرجى تسجيل الدخول أولاً");

  try {
    const body = await request.json();
    const validation = createIntentSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("بيانات غير صالحة", validation.error.issues);
    }

    const { amount, currency, paymentMethod, orderId, callbackUrl, cancelUrl } = validation.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, orderNumber: true, userId: true, totalAmount: true, paymentStatus: true },
    });

    if (!order) return notFoundResponse("الطلب غير موجود");
    if (order.userId !== user.id) return errorResponse("هذا الطلب لا يتبع لك", "FORBIDDEN", 403);
    if (order.paymentStatus === "PAID") return errorResponse("تم دفع هذا الطلب بالفعل", "ALREADY_PAID");

    if (paymentMethod === "WALLET") {
      const result = await createWalletPayment(user.id, amount, orderId, order.orderNumber);
      if (!result.success) {
        return errorResponse(result.error || "فشل الدفع عبر المحفظة");
      }
      return successResponse(result, "تم الدفع عبر المحفظة بنجاح");
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const result = await createPaymentIntent({
      amount,
      currency,
      orderId,
      orderNumber: order.orderNumber,
      customerName: user.name,
      customerPhone: user.phone,
      customerEmail: user.email || undefined,
      description: `طلب #${order.orderNumber} - سوق الزعيم`,
      paymentMethod,
      callbackUrl: callbackUrl || `${appUrl}/api/payments/confirm?order_id=${orderId}`,
      cancelUrl: cancelUrl || `${appUrl}/orders/${orderId}`,
    });

    if (!result.success) {
      return errorResponse(result.error || "فشل إنشاء عملية الدفع");
    }

    return successResponse(result, "تم إنشاء عملية الدفع بنجاح");
  } catch (error) {
    console.error("Create payment intent error:", error);
    return errorResponse("فشل إنشاء عملية الدفع");
  }
}
