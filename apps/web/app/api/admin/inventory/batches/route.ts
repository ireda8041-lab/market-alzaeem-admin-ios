import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "inventory.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const branchId = searchParams.get("branchId");
    const expiringSoon = searchParams.get("expiringSoon");
    const productId = searchParams.get("productId");
    const search = searchParams.get("search");
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50")));

    const where: Record<string, unknown> = {};
    if (branchId) where.branchId = parseInt(branchId);
    if (productId) where.productId = parseInt(productId);

    if (expiringSoon === "true") {
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      where.expiryDate = { not: null, lte: thirtyDaysFromNow, gte: new Date() };
      where.quantity = { gt: 0 };
    }

    if (search) {
      where.product = { name: { contains: search, mode: "insensitive" } };
    }

    const skip = (page - 1) * limit;

    const [batches, total] = await Promise.all([
      prisma.productBatch.findMany({
        where: where as never,
        include: {
          product: { select: { id: true, name: true, slug: true, sku: true, imageUrl: true, price: true } },
          branch: { select: { id: true, name: true } },
        },
        orderBy: [{ expiryDate: { sort: "asc", nulls: "last" } }, { receivedDate: "desc" }],
        skip,
        take: limit,
      }),
      prisma.productBatch.count({ where: where as never }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return successResponse({ batches, total, page, limit, totalPages });
  } catch (error) {
    return errorResponse("فشل تحميل الباتشات");
  }
}
