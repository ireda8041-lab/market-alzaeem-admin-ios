import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { getPaymentGateway, PaymentWebhookEvent } from "@/lib/payment";
import { verifyWebhookSignature } from "@/lib/services/payment-service";
import { sendOrderStatusNotification } from "@/lib/notifications";
import { createAuditLog } from "@/lib/audit";

export async function POST(request: NextRequest) {
  try {
    const gateway = request.headers.get("x-payment-gateway") || "tap";
    const rawBody = await request.text();
    const signature = request.headers.get("x-signature") || "";

    if (!verifyWebhookSignature(gateway, rawBody, signature)) {
      return errorResponse("توقيع غير صالح", "INVALID_SIGNATURE", 401);
    }

    const body = JSON.parse(rawBody);

    const event: PaymentWebhookEvent = {
      gateway,
      transactionId: body.id || body.data?.id || "",
      status: mapStatus(gateway, body),
      amount: body.amount || body.data?.amount || 0,
      currency: body.currency || body.data?.currency || "KWD",
      metadata: body.metadata || body.data?.metadata || {},
      rawBody,
      signature,
    };

    const orderId = event.metadata.order_id as number || event.metadata.order as number;
    if (!orderId) {
      return errorResponse("رقم الطلب غير موجود في البيانات", "INVALID_METADATA");
    }

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      return errorResponse("الطلب غير موجود", "ORDER_NOT_FOUND");
    }

    await prisma.$transaction(async (tx) => {
      if (event.status === "PAID") {
        await tx.order.update({
          where: { id: orderId },
          data: { paymentStatus: "PAID" },
        });

        await tx.payment.create({
          data: {
            orderId,
            amount: event.amount / (gateway === "moyasar" ? 100 : 1),
            method: order.paymentMethod,
            status: "PAID",
            transactionId: event.transactionId,
          },
        });

        await tx.orderStatusHistory.create({
          data: {
            orderId,
            status: order.status,
            note: `تم تأكيد الدفع عبر ${gateway} (المعاملة: ${event.transactionId})`,
          },
        });
      } else if (event.status === "FAILED") {
        await tx.order.update({
          where: { id: orderId },
          data: { paymentStatus: "FAILED" },
        });

        await tx.payment.create({
          data: {
            orderId,
            amount: event.amount / (gateway === "moyasar" ? 100 : 1),
            method: order.paymentMethod,
            status: "FAILED",
            transactionId: event.transactionId,
            note: "فشل الدفع",
          },
        });

        await tx.orderStatusHistory.create({
          data: {
            orderId,
            status: order.status,
            note: `فشل الدفع عبر ${gateway} (المعاملة: ${event.transactionId})`,
          },
        });
      } else if (event.status === "REFUNDED") {
        await tx.order.update({
          where: { id: orderId },
          data: { paymentStatus: "REFUNDED" },
        });

        await tx.payment.create({
          data: {
            orderId,
            amount: event.amount / (gateway === "moyasar" ? 100 : 1),
            method: order.paymentMethod,
            status: "REFUNDED",
            transactionId: event.transactionId,
            note: "تم الاسترداد",
          },
        });

        await refundWalletIfApplicable(tx, order, event);

        await tx.orderStatusHistory.create({
          data: {
            orderId,
            status: order.status,
            note: `تم استرداد المبلغ عبر ${gateway} (المعاملة: ${event.transactionId})`,
          },
        });
      }
    });

    if (event.status === "PAID") {
      await sendOrderStatusNotification(orderId, order.status);
    }

    await createAuditLog(
      event.status === "PAID" ? "WEBHOOK_PAYMENT_CONFIRMED" :
        event.status === "FAILED" ? "WEBHOOK_PAYMENT_FAILED" : "WEBHOOK_PAYMENT_REFUNDED",
      "Payment",
      event.transactionId,
      null,
      { gateway, orderId },
      { status: event.status, amount: event.amount }
    );

    return successResponse({ received: true }, "تم معالجة الـ webhook");
  } catch (error) {
    console.error("Payment webhook error:", error);
    return successResponse({ received: true }, "تم استلام الـ webhook");
  }
}

async function refundWalletIfApplicable(tx: any, order: any, event: PaymentWebhookEvent) {
  if (order.paymentMethod !== "WALLET") return;

  const wallet = await tx.wallet.findUnique({ where: { userId: order.userId } });
  if (!wallet) return;

  const refundAmount = event.amount / (event.gateway === "moyasar" ? 100 : 1);
  const newBalance = wallet.balance + refundAmount;

  await tx.wallet.update({
    where: { id: wallet.id },
    data: { balance: newBalance },
  });

  await tx.walletTransaction.create({
    data: {
      walletId: wallet.id,
      type: "REFUND",
      amount: refundAmount,
      points: 0,
      balanceAfter: newBalance,
      pointsAfter: wallet.points,
      description: `استرداد للطلب #${order.orderNumber}`,
      reference: `REFUND_${event.transactionId}`,
      referenceType: "ORDER",
      referenceId: order.id,
    },
  });
}

function mapStatus(gateway: string, body: any): "PAID" | "FAILED" | "REFUNDED" {
  const status = (body.status || body.data?.status || "").toLowerCase();

  if (["captured", "paid", "success", "completed"].includes(status)) return "PAID";
  if (["failed", "declined", "error", "cancelled"].includes(status)) return "FAILED";
  if (["refunded", "refund"].includes(status)) return "REFUNDED";

  return "FAILED";
}
