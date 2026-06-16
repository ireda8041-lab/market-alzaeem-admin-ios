import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse, notFoundResponse } from "@/lib/api-response";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const productId = parseInt(id);

    if (isNaN(productId)) {
      const product = await prisma.product.findUnique({
        where: { slug: id },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          images: { orderBy: { sortOrder: "asc" } },
        },
      });

      if (!product) return notFoundResponse("Product not found");
      return successResponse({ product });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    });

    if (!product) return notFoundResponse("Product not found");

    const related = await prisma.product.findMany({
      where: { categoryId: product.categoryId, id: { not: product.id }, isActive: true },
      take: 8,
      select: {
        id: true, name: true, slug: true, price: true,
        wholesalePrice: true, imageUrl: true, stock: true,
      },
    });

    return successResponse({ product, related });
  } catch (error) {
    console.error("Product fetch error:", error);
    return errorResponse("Failed to fetch product");
  }
}
