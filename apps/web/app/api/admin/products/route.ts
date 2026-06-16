import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { cacheDelPattern, cacheDel, CACHE_KEYS } from "@/lib/cache";

async function invalidateProductCache() {
  await Promise.all([
    cacheDelPattern("products:*"),
    cacheDel(CACHE_KEYS.categories),
  ]);
}

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search");
    const categoryId = searchParams.get("categoryId");
    const lowStock = searchParams.get("lowStock");
    const sort = searchParams.get("sort") || "createdAt";
    const order = searchParams.get("order") || "desc";

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { sku: { contains: search, mode: "insensitive" } },
      ];
    }
    if (categoryId) where.categoryId = parseInt(categoryId);
    if (lowStock === "true") where.stock = { lte: prisma.product.fields.minStockAlert };

    const allowedSorts = ["price", "name", "createdAt", "stock"];
    const sortField = allowedSorts.includes(sort) ? sort : "createdAt";
    const sortOrder = order === "asc" ? "asc" : "desc";

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: where as never,
        orderBy: { [sortField]: sortOrder },
        skip,
        take: limit,
      }),
      prisma.product.count({ where: where as never }),
    ]);

    return successResponse({
      products,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin products fetch error:", error);
    return errorResponse("Failed to fetch products");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !["SUPER_ADMIN", "ADMIN", "INVENTORY_MANAGER"].includes(user.role)) {
    return unauthorizedResponse();
  }

  try {
    const body = await request.json();

    const slug = body.slug || body.name
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();

    const product = await prisma.product.create({
      data: {
        name: body.name,
        slug,
        sku: body.sku,
        barcode: body.barcode,
        description: body.description,
        shortDescription: body.shortDescription,
        price: parseFloat(body.price),
        wholesalePrice: body.wholesalePrice ? parseFloat(body.wholesalePrice) : null,
        costPrice: body.costPrice ? parseFloat(body.costPrice) : null,
        stock: parseInt(body.stock || "0"),
        minStockAlert: parseInt(body.minStockAlert || "5"),
        isActive: body.isActive !== false,
        isFeatured: body.isFeatured === true,
        imageUrl: body.imageUrl,
        categoryId: parseInt(body.categoryId),
        vendorId: body.vendorId ? parseInt(body.vendorId) : null,
        unit: body.unit,
        weight: body.weight ? parseFloat(body.weight) : null,
      },
    });

    await invalidateProductCache();

    return successResponse({ product }, "Product created", 201);
  } catch (error: any) {
    if (error?.code === "P2002") {
      return errorResponse("Product with this slug or SKU already exists", "DUPLICATE");
    }
    console.error("Product create error:", error);
    return errorResponse("Failed to create product");
  }
}
