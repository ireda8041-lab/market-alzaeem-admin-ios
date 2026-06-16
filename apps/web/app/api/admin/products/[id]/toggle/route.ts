import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.toggle_availability")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const productId = parseInt(id);

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return notFoundResponse("Product not found");

    const updated = await prisma.product.update({
      where: { id: productId },
      data: { isActive: !product.isActive },
      select: { id: true, name: true, isActive: true },
    });

    await createAuditLog(
      "PRODUCT_TOGGLED",
      "Product",
      String(productId),
      user.id,
      { isActive: product.isActive },
      { isActive: updated.isActive }
    );

    return successResponse(
      { product: updated },
      `Product ${updated.isActive ? "activated" : "deactivated"}`
    );
  } catch (error) {
    console.error("Toggle product error:", error);
    return errorResponse("Failed to toggle product");
  }
}
