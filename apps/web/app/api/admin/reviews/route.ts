import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const approved = searchParams.get("approved");
    const productId = searchParams.get("productId");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (approved === "true") where.isApproved = true;
    if (approved === "false") where.isApproved = false;
    if (productId) where.productId = parseInt(productId);

    const [reviews, total] = await Promise.all([
      prisma.productReview.findMany({
        where: where as never,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, name: true, phone: true } },
          product: { select: { id: true, name: true, slug: true, imageUrl: true } },
        },
      }),
      prisma.productReview.count({ where: where as never }),
    ]);

    return successResponse({
      reviews,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin reviews fetch error:", error);
    return errorResponse("Failed to fetch reviews");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.update")) return unauthorizedResponse();

  try {
    const { id, isApproved } = await request.json();
    if (!id) return errorResponse("Review ID is required");

    const review = await prisma.productReview.update({
      where: { id },
      data: { isApproved },
    });

    await createAuditLog("REVIEW_UPDATED", "Review", String(id), user.id, null, { isApproved });

    return successResponse({ review }, isApproved ? "تم قبول التقييم" : "تم رفض التقييم");
  } catch (error) {
    console.error("Review update error:", error);
    return errorResponse("Failed to update review");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.delete")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const id = parseInt(searchParams.get("id") || "");
    if (!id) return errorResponse("Review ID is required");

    await prisma.productReview.delete({ where: { id } });
    await createAuditLog("REVIEW_DELETED", "Review", String(id), user.id);

    return successResponse(null, "تم حذف التقييم");
  } catch (error) {
    console.error("Review delete error:", error);
    return errorResponse("Failed to delete review");
  }
}
