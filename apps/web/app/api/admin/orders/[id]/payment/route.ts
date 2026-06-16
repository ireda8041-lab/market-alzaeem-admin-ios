import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { z } from "zod";
import { ORDER_ACTION_ROLES } from "@/lib/rbac";

const paymentSchema = z.object({
  paymentStatus: z.enum(["UNPAID", "PAID", "FAILED", "REFUNDED", "PARTIALLY_PAID"]),
  transactionId: z.string().optional(),
  adminNote: z.string().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !ORDER_ACTION_ROLES.includes(user.role as never)) return unauthorizedResponse();

  try {
    const { id } = await params;
    const orderId = parseInt(id);

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return notFoundResponse("Order not found");

    const body = await request.json();
    const validation = paymentSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { paymentStatus, transactionId, adminNote } = validation.data;

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { paymentStatus, adminNote: adminNote ?? order.adminNote },
    });

    if (transactionId) {
      await prisma.payment.create({
        data: {
          orderId,
          amount: order.totalAmount,
          method: order.paymentMethod,
          status: paymentStatus,
          transactionId,
        },
      });
    }

    await prisma.orderStatusHistory.create({
      data: {
        orderId,
        status: order.status,
        note: `Payment status changed to ${paymentStatus}${transactionId ? ` (Txn: ${transactionId})` : ""}`,
        changedById: user.id,
      },
    });

    await createAuditLog("ORDER_PAYMENT_UPDATED", "Order", String(orderId), user.id,
      { paymentStatus: order.paymentStatus }, { paymentStatus }
    );

    return successResponse({ order: updated }, `Payment status updated to ${paymentStatus}`);
  } catch (error) {
    console.error("Payment update error:", error);
    return errorResponse("Failed to update payment");
  }
}
