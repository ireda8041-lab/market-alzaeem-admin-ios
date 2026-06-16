import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { productSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";
import { sendLowStockNotification } from "@/lib/notifications";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.view")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const productId = parseInt(id);

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: true,
        images: { orderBy: { sortOrder: "asc" } },
        inventory: { include: { branch: { select: { id: true, name: true } } } },
        _count: { select: { orderItems: true } },
      },
    });

    if (!product) return notFoundResponse("Product not found");
    return successResponse({ product });
  } catch (error) {
    console.error("Admin product fetch error:", error);
    return errorResponse("Failed to fetch product");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.update")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const productId = parseInt(id);

    const existing = await prisma.product.findUnique({ where: { id: productId } });
    if (!existing) return notFoundResponse("Product not found");

    const body = await request.json();

    if (body.images !== undefined) {
      await prisma.productImage.deleteMany({ where: { productId } });
      if (body.images.length > 0) {
        await prisma.productImage.createMany({
          data: body.images.map((img: { url: string; alt?: string; sortOrder?: number }) => ({
            productId,
            url: img.url,
            alt: img.alt,
            sortOrder: img.sortOrder || 0,
          })),
        });
      }
      delete body.images;
    }

    if (Object.keys(body).length > 0) {
      await prisma.product.update({
        where: { id: productId },
        data: body,
      });

      if (body.stock !== undefined && body.stock <= (body.minStockAlert || existing.minStockAlert)) {
        await sendLowStockNotification(productId);
      }
    }

    await createAuditLog("PRODUCT_UPDATED", "Product", String(productId), user.id, existing, body);

    const updated = await prisma.product.findUnique({
      where: { id: productId },
      include: { category: true, images: { orderBy: { sortOrder: "asc" } } },
    });

    return successResponse({ product: updated }, "Product updated");
  } catch (error) {
    console.error("Admin product update error:", error);
    return errorResponse("Failed to update product");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.delete")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const productId = parseInt(id);

    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return notFoundResponse("Product not found");

    await prisma.product.update({
      where: { id: productId },
      data: { isActive: false },
    });

    await createAuditLog("PRODUCT_DELETED", "Product", String(productId), user.id, { isActive: true }, { isActive: false });

    return successResponse(null, "Product deactivated");
  } catch (error) {
    console.error("Admin product delete error:", error);
    return errorResponse("Failed to delete product");
  }
}
