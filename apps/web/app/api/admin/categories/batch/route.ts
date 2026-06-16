import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "categories.delete")) return unauthorizedResponse();

  try {
    const { ids } = await request.json();
    if (!Array.isArray(ids) || ids.length === 0) return errorResponse("IDs array is required");

    await prisma.category.updateMany({ where: { id: { in: ids } }, data: { isActive: false } });

    await createAuditLog("CATEGORIES_BATCH_DELETED", "Category", ids.join(","), user.id, null, { count: ids.length });

    return successResponse(null, `${ids.length} تصنيف تم تعطيله`);
  } catch (error) {
    console.error("Batch category delete error:", error);
    return errorResponse("Failed to batch delete categories");
  }
}