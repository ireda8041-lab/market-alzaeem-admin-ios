import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { ORDER_ACTION_ROLES } from "@/lib/rbac";
import { processRefund } from "@/lib/services/payment-service";
import { z } from "zod";

const refundSchema = z.object({
  amount: z.number().min(0.001).optional(),
  reason: z.string().optional(),
  gateway: z.string().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !ORDER_ACTION_ROLES.includes(user.role as never)) return unauthorizedResponse();

  try {
    const { id } = await params;
    const orderId = parseInt(id);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        payments: {
          where: { status: "PAID" },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!order) return notFoundResponse("الطلب غير موجود");
    if (order.paymentStatus !== "PAID") return errorResponse("لم يتم دفع هذا الطلب", "NOT_PAID");

    const body = await request.json();
    const validation = refundSchema.safeParse(body);
    const refundAmount = validation.success ? validation.data.amount || order.totalAmount : order.totalAmount;
    const reason = validation.success ? validation.data.reason : undefined;
    const gateway = validation.success ? validation.data.gateway : undefined;

    const lastPayment = order.payments[0];
    let refundResult: { success: boolean; transactionId?: string; paymentStatus: string; error?: string } | undefined;

    if (lastPayment?.transactionId && !lastPayment.transactionId.startsWith("wallet_") && !lastPayment.transactionId.startsWith("cod_")) {
      refundResult = await processRefund({
        transactionId: lastPayment.transactionId,
        amount: refundAmount,
        gateway,
      });
    }

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: orderId },
        data: { paymentStatus: "REFUNDED" },
      });

      await tx.payment.create({
        data: {
          orderId,
          amount: refundAmount,
          method: order.paymentMethod,
          status: "REFUNDED",
          transactionId: refundResult?.transactionId || `refund_${Date.now()}`,
          note: reason || "تم الاسترداد من قبل الإدارة",
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: order.status,
          note: `تم استرداد ${refundAmount} للطلب #${order.orderNumber}${reason ? ` (${reason})` : ""}`,
          changedById: user.id,
        },
      });

      if (order.paymentMethod === "WALLET") {
        const wallet = await tx.wallet.findUnique({ where: { userId: order.userId } });
        if (wallet) {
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
              reference: `REFUND_${order.orderNumber}`,
              referenceType: "ORDER",
              referenceId: orderId,
            },
          });
        }
      }
    });

    await createAuditLog("ORDER_REFUND", "Order", String(orderId), user.id,
      { paymentStatus: order.paymentStatus }, { paymentStatus: "REFUNDED", amount: refundAmount }
    );

    return successResponse({ refunded: true, amount: refundAmount }, "تم استرداد المبلغ بنجاح");
  } catch (error) {
    console.error("Refund error:", error);
    return errorResponse("فشل استرداد المبلغ");
  }
}
