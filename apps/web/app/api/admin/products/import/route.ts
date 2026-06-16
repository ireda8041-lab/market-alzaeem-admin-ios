import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.create")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const products = Array.isArray(body.products) ? body.products : [];
    if (products.length === 0) return errorResponse("No products to import");

    const categoryId = body.categoryId;
    if (!categoryId) return errorResponse("Category ID is required");

    let created = 0;
    let skipped = 0;

    for (const p of products) {
      if (!p.name || !p.price) { skipped++; continue; }
      try {
        await prisma.product.create({
          data: {
            name: String(p.name),
            slug: String(p.slug || p.name).toLowerCase().replace(/[^a-z0-9\u0621-\u064A]+/g, "-").replace(/^-|-$/g, ""),
            price: parseFloat(p.price) || 0,
            wholesalePrice: p.wholesalePrice ? parseFloat(p.wholesalePrice) : null,
            costPrice: p.costPrice ? parseFloat(p.costPrice) : null,
            stock: parseInt(p.stock) || 0,
            sku: p.sku || null,
            barcode: p.barcode || null,
            shortDescription: p.shortDescription || null,
            description: p.description || null,
            categoryId: parseInt(String(categoryId)),
          },
        });
        created++;
      } catch { skipped++; }
    }

    return successResponse({ created, skipped }, `Imported ${created} products, ${skipped} skipped`);
  } catch (error) {
    console.error("Product import error:", error);
    return errorResponse("Failed to import products");
  }
}
