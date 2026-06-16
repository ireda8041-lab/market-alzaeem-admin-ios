import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "orders.assign_delivery")) return unauthorizedResponse();
  try {
    const { orderId } = await request.json();
    if (!orderId) return errorResponse("Order ID is required");

    const order = await prisma.order.findUnique({ where: { id: orderId }, select: { branchId: true, deliveryZoneId: true } });
    if (!order) return errorResponse("Order not found", "NOT_FOUND", 404);

    const agents = await prisma.user.findMany({
      where: { role: "DELIVERY_AGENT", isActive: true, ...(order.branchId ? { branchId: order.branchId } : {}) },
      include: { _count: { select: { orders: true } } },
    });

    if (agents.length === 0) return errorResponse("No available delivery agents", "NO_AGENTS", 400);

    agents.sort((a, b) => a._count.orders - b._count.orders);
    const agent = agents[0];

    await prisma.order.update({ where: { id: orderId }, data: { deliveryAgentId: agent.id } });
    return successResponse({ agent: { id: agent.id, name: agent.name, phone: agent.phone } }, "Agent assigned");
  } catch (error) { return errorResponse("Failed to assign agent"); }
}
