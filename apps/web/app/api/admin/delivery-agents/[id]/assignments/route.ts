import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.view")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const agentId = parseInt(id);

    const agent = await prisma.user.findFirst({
      where: { id: agentId, role: "DELIVERY_AGENT" },
      select: { id: true, name: true, phone: true, isActive: true, branchId: true, branch: { select: { name: true } } },
    });
    if (!agent) return notFoundResponse("المندوب غير موجود");

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const skip = (page - 1) * limit;

    const [assignments, total, stats] = await Promise.all([
      prisma.deliveryAssignment.findMany({
        where: { agentId },
        include: {
          order: { select: { orderNumber: true, totalAmount: true, status: true, addressToShip: true, createdAt: true } },
          assignedBy: { select: { name: true } },
        },
        orderBy: { assignedAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.deliveryAssignment.count({ where: { agentId } }),
      prisma.deliveryAssignment.groupBy({
        by: ["status"],
        where: { agentId },
        _count: { id: true },
      }),
    ]);

    const statusStats = Object.fromEntries(stats.map((s) => [s.status, s._count.id]));

    return successResponse({
      agent,
      assignments,
      statusStats,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Agent assignments fetch error:", error);
    return errorResponse("فشل تحميل التكليفات");
  }
}
