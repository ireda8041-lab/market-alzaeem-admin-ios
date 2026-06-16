import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.update")) return unauthorizedResponse();

  try {
    const { ids, action, value } = await request.json();
    if (!Array.isArray(ids) || ids.length === 0) return errorResponse("IDs array is required");
    if (!action) return errorResponse("Action is required");

    let updated = 0;
    if (action === "activate") {
      const result = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { isActive: true } });
      updated = result.count;
    } else if (action === "deactivate") {
      const result = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { isActive: false } });
      updated = result.count;
    } else if (action === "markFeatured") {
      const result = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { isFeatured: true } });
      updated = result.count;
    } else if (action === "unmarkFeatured") {
      const result = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { isFeatured: false } });
      updated = result.count;
    } else if (action === "delete") {
      await prisma.product.updateMany({ where: { id: { in: ids } }, data: { isActive: false } });
      updated = ids.length;
    } else if (action === "adjustPricePercent") {
      const products = await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, price: true } });
      const factor = 1 + (value || 0) / 100;
      for (const p of products) {
        await prisma.product.update({ where: { id: p.id }, data: { price: Math.round(p.price * factor * 100) / 100 } });
      }
      updated = products.length;
    } else if (action === "adjustWholesalePercent") {
      const products = await prisma.product.findMany({ where: { id: { in: ids } }, select: { id: true, wholesalePrice: true } });
      const factor = 1 + (value || 0) / 100;
      for (const p of products) {
        if (p.wholesalePrice) {
          await prisma.product.update({ where: { id: p.id }, data: { wholesalePrice: Math.round(p.wholesalePrice * factor * 100) / 100 } });
        }
      }
      updated = products.length;
    } else {
      if (value !== undefined) {
        const result = await prisma.product.updateMany({ where: { id: { in: ids } }, data: { [action]: value } });
        updated = result.count;
      } else return errorResponse("Value is required for custom action");
    }

    await createAuditLog(`PRODUCTS_BATCH_${action.toUpperCase()}`, "Product", ids.join(","), user.id, null, { count: updated });

    return successResponse({ updated }, `${updated} منتج تم تحديثه`);
  } catch (error) {
    console.error("Batch products error:", error);
    return errorResponse("Failed to batch update products");
  }
}