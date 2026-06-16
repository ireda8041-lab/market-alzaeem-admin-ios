import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, unauthorizedResponse, errorResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "inventory.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "30"), 100);

    const where: Record<string, unknown> = {
      action: { in: ["INVENTORY_ADJUSTED", "INVENTORY_TRANSFERRED"] },
      entity: "InventoryItem",
    };

    if (productId) {
      where.entityId = String(productId);
    }

    const [movements, total] = await Promise.all([
      prisma.auditLog.findMany({
        where: where as never,
        include: { user: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditLog.count({ where: where as never }),
    ]);

    return successResponse({
      movements: movements.map((m) => ({
        id: m.id,
        action: m.action,
        oldValue: m.oldValue,
        newValue: m.newValue,
        entityId: m.entityId,
        changedBy: m.user?.name || "System",
        createdAt: m.createdAt,
      })),
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Stock history error:", error);
    return errorResponse("Failed to fetch stock history");
  }
}
