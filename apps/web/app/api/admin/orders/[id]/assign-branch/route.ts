import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { z } from "zod";
import { ORDER_ACTION_ROLES } from "@/lib/rbac";

const assignBranchSchema = z.object({
  branchId: z.number().int().positive(),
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
    const validation = assignBranchSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const branch = await prisma.branch.findUnique({ where: { id: validation.data.branchId } });
    if (!branch) return notFoundResponse("Branch not found");

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: { branchId: validation.data.branchId },
    });

    await prisma.orderStatusHistory.create({
      data: {
        orderId,
        status: order.status,
        note: `Branch assigned: ${branch.name}`,
        changedById: user.id,
      },
    });

    await createAuditLog("ORDER_BRANCH_ASSIGNED", "Order", String(orderId), user.id,
      { branchId: order.branchId }, { branchId: validation.data.branchId }
    );

    return successResponse({ order: updated }, `Branch assigned to ${branch.name}`);
  } catch (error) {
    console.error("Assign branch error:", error);
    return errorResponse("Failed to assign branch");
  }
}
