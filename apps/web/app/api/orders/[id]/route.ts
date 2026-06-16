import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/api-response";
import { sendOrderStatusNotification } from "@/lib/notifications";
import { createAuditLog } from "@/lib/audit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { id } = await params;
    const orderId = parseInt(id);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        items: { include: { product: { include: { images: true } } } },
        statusHistory: { orderBy: { createdAt: "desc" } },
        branch: { select: { id: true, name: true, phone: true } },
        payments: true,
      },
    });

    if (!order) return notFoundResponse("Order not found");
    if (order.userId !== user.id && !["SUPER_ADMIN", "ADMIN", "MANAGER"].includes(user.role)) {
      return unauthorizedResponse();
    }

    return successResponse({ order });
  } catch (error) {
    console.error("Order fetch error:", error);
    return errorResponse("Failed to fetch order");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { id } = await params;
    const orderId = parseInt(id);

    if (user.id === orderId || user.role === "CUSTOMER" || user.role === "B2B_CUSTOMER") {
      const order = await prisma.order.findUnique({ where: { id: orderId } });
      if (!order || order.userId !== user.id) return notFoundResponse("Order not found");

      if (order.status !== "PENDING") {
        return errorResponse("Only pending orders can be cancelled", "INVALID_STATUS");
      }

      const updatedOrder = await prisma.$transaction(async (tx) => {
        const updated = await tx.order.update({
          where: { id: orderId },
          data: { status: "CANCELLED" },
        });

        await tx.orderStatusHistory.create({
          data: { orderId, status: "CANCELLED", note: "Cancelled by customer" },
        });

        for (const item of await tx.orderItem.findMany({ where: { orderId } })) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }

        return updated;
      });

      return successResponse({ order: updatedOrder }, "Order cancelled");
    }

    return errorResponse("Forbidden", "FORBIDDEN", 403);
  } catch (error) {
    console.error("Order update error:", error);
    return errorResponse("Failed to update order");
  }
}
