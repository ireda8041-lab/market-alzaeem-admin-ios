import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { z } from "zod";
import { ORDER_ACTION_ROLES } from "@/lib/rbac";

const assignDeliverySchema = z.object({
  deliveryAgentId: z.number().int().positive(),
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
    const validation = assignDeliverySchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const agent = await prisma.user.findFirst({
      where: { id: validation.data.deliveryAgentId, role: "DELIVERY_AGENT", isActive: true },
    });
    if (!agent) return notFoundResponse("Delivery agent not found");

    const updated = await prisma.$transaction(async (tx) => {
      const o = await tx.order.update({
        where: { id: orderId },
        data: {
          deliveryAgentId: validation.data.deliveryAgentId,
          status: order.status === "PENDING" || order.status === "ACCEPTED" ? "OUT_FOR_DELIVERY" : order.status,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          status: o.status,
          note: `تم التكليف لـ ${agent.name}`,
          changedById: user.id,
        },
      });

      await tx.deliveryAssignment.create({
        data: {
          orderId,
          agentId: validation.data.deliveryAgentId,
          assignedById: user.id,
          status: "ASSIGNED",
          note: body.note || null,
        },
      });

      return o;
    });

    await createAuditLog("ORDER_DELIVERY_ASSIGNED", "Order", String(orderId), user.id,
      { deliveryAgentId: order.deliveryAgentId }, { deliveryAgentId: validation.data.deliveryAgentId }
    );

    return successResponse({ order: updated }, `تم تكليف ${agent.name} بالتوصيل`);
  } catch (error) {
    console.error("Assign delivery error:", error);
    return errorResponse("Failed to assign delivery");
  }
}
