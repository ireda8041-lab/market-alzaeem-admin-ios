import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { orderStatusSchema } from "@/lib/validations";
import { sendOrderStatusNotification } from "@/lib/notifications";
import { createAuditLog } from "@/lib/audit";
import { ORDER_ACTION_ROLES } from "@/lib/rbac";
import { awardOrderPoints } from "@/lib/loyalty";
import { eventBus } from "@/lib/realtime/event-bus";
import { emitToWSServer } from "@/lib/realtime/emit-remote";

export async function GET(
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
        user: { select: { id: true, name: true, phone: true, email: true, customerType: true } },
        items: { include: { product: { include: { images: true } } } },
        statusHistory: { orderBy: { createdAt: "desc" } },
        branch: true,
        payments: true,
        coupon: true,
      },
    });

    if (!order) return notFoundResponse("Order not found");
    if (user.branchId && order.branchId !== user.branchId && !["SUPER_ADMIN", "ADMIN"].includes(user.role)) {
      return unauthorizedResponse();
    }

    return successResponse({ order });
  } catch (error) {
    console.error("Admin order detail error:", error);
    return errorResponse("Failed to fetch order");
  }
}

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

    if (body.status) {
      const validation = orderStatusSchema.safeParse(body);
      if (!validation.success) {
        return validationErrorResponse("Validation failed", validation.error.issues);
      }

      const { status, note } = validation.data;

      if (status === "CANCELLED" || status === "REJECTED") {
        const items = await prisma.orderItem.findMany({ where: { orderId } });
        for (const item of items) {
          await prisma.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      if (status === "DELIVERED") {
        await prisma.order.update({
          where: { id: orderId },
          data: { paymentStatus: "PAID" },
        });
      }

      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { status },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId,
          status,
          note: note || `Status changed to ${status}`,
          changedById: user.id,
        },
      });

      await sendOrderStatusNotification(orderId, status);

      if (status === "DELIVERED") {
        await awardOrderPoints(orderId);
      }

      await createAuditLog(
        "ORDER_STATUS_CHANGED",
        "Order",
        String(orderId),
        user.id,
        { status: order.status },
        { status: status }
      );

      const ev = { event: "order_status_changed", data: { orderId, orderNumber: order.orderNumber, status, previousStatus: order.status }, timestamp: new Date().toISOString() };
      eventBus.emit(ev);
      emitToWSServer(ev);

      return successResponse({ order: updatedOrder }, "Order status updated");
    }

    if (body.branchId !== undefined) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { branchId: body.branchId },
      });

      await createAuditLog(
        "ORDER_BRANCH_ASSIGNED",
        "Order",
        String(orderId),
        user.id,
        { branchId: order.branchId },
        { branchId: body.branchId }
      );

      return successResponse({ order: updatedOrder }, "Branch assigned");
    }

    if (body.deliveryAgentId !== undefined) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { deliveryAgentId: body.deliveryAgentId },
      });

      return successResponse({ order: updatedOrder }, "Delivery agent assigned");
    }

    if (body.adminNote !== undefined) {
      const updatedOrder = await prisma.order.update({
        where: { id: orderId },
        data: { adminNote: body.adminNote },
      });

      return successResponse({ order: updatedOrder }, "Admin note updated");
    }

    return errorResponse("No valid update field provided");
  } catch (error) {
    console.error("Admin order update error:", error);
    return errorResponse("Failed to update order");
  }
}
