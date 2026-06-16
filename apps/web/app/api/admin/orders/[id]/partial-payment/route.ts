import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "orders.update_status")) return unauthorizedResponse();
  try {
    const { id } = await params;
    const orderId = parseInt(id);
    const { amount, method, note } = await request.json();
    if (!amount || amount <= 0) return errorResponse("Amount is required");

    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { totalAmount: true, paymentStatus: true, orderNumber: true } });
    if (!order) return errorResponse("Order not found", "NOT_FOUND", 404);

    const payment = await prisma.payment.create({
      data: { amount, method: method || "BANK_TRANSFER", status: "PAID", orderId, note: note || "Partial payment" },
    });

    const totalPaid = await prisma.payment.aggregate({ where: { orderId, status: "PAID" }, _sum: { amount: true } });
    const newPaymentStatus = (totalPaid._sum.amount || 0) >= order.totalAmount ? "PAID" : "PARTIALLY_PAID";

    await prisma.order.update({ where: { id: orderId }, data: { paymentStatus: newPaymentStatus as any } });
    await createAuditLog("PARTIAL_PAYMENT", "Order", String(orderId), user.id, null, { amount, method });

    return successResponse({ payment, paymentStatus: newPaymentStatus, totalPaid: totalPaid._sum.amount }, "Payment recorded", 201);
  } catch (error) { return errorResponse("Failed to record payment"); }
}
