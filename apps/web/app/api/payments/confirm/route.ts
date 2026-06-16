import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/api-response";
import { confirmPayment } from "@/lib/services/payment-service";
import { sendOrderStatusNotification } from "@/lib/notifications";
import { z } from "zod";

const confirmSchema = z.object({
  transactionId: z.string().min(1, "رقم المعاملة مطلوب"),
  orderId: z.number().int().min(1, "رقم الطلب مطلوب"),
  status: z.enum(["PAID", "FAILED"]).default("PAID"),
  gateway: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse("يرجى تسجيل الدخول أولاً");

  try {
    const body = await request.json();
    const validation = confirmSchema.safeParse(body);
    if (!validation.success) {
      return errorResponse("بيانات غير صالحة", "VALIDATION_ERROR", 422);
    }

    const { transactionId, orderId, status, gateway } = validation.data;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      select: { id: true, orderNumber: true, userId: true, paymentStatus: true, status: true },
    });

    if (!order) return notFoundResponse("الطلب غير موجود");
    if (order.paymentStatus === "PAID") return errorResponse("تم دفع هذا الطلب بالفعل", "ALREADY_PAID");

    const result = await confirmPayment({ transactionId, orderId, gateway, status });
    if (!result.success) {
      return errorResponse(result.error || "فشل تأكيد الدفع");
    }

    if (status === "PAID") {
      await sendOrderStatusNotification(orderId, order.status);
    }

    return successResponse(result, status === "PAID" ? "تم تأكيد الدفع بنجاح" : "فشل الدفع");
  } catch (error) {
    console.error("Confirm payment error:", error);
    return errorResponse("فشل تأكيد الدفع");
  }
}

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse("يرجى تسجيل الدخول أولاً");

  const { searchParams } = new URL(request.url);
  const transactionId = searchParams.get("transaction_id");
  const orderId = searchParams.get("order_id");
  const status = searchParams.get("status") || "PAID";

  if (!transactionId || !orderId) {
    return errorResponse("معاملات غير صالحة", "INVALID_PARAMS");
  }

  try {
    const order = await prisma.order.findUnique({
      where: { id: parseInt(orderId) },
      select: { id: true, paymentStatus: true, status: true },
    });

    if (!order) return notFoundResponse("الطلب غير موجود");
    if (order.paymentStatus === "PAID") {
      return successResponse({ transactionId, paymentStatus: "PAID" }, "تم الدفع مسبقاً");
    }

    const result = await confirmPayment({
      transactionId,
      orderId: parseInt(orderId),
      status: status as "PAID" | "FAILED",
    });

    if (result.success && status === "PAID") {
      await sendOrderStatusNotification(parseInt(orderId), order.status);
    }

    return successResponse(result, status === "PAID" ? "تم تأكيد الدفع بنجاح" : "فشل الدفع");
  } catch (error) {
    console.error("Payment callback error:", error);
    return errorResponse("فشل معالجة رد الدفع");
  }
}
