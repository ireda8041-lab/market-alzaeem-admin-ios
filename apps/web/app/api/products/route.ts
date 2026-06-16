import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { successResponse, cachedResponse, errorResponse } from "@/lib/api-response";
import { cacheGet, cacheSet, cacheDelPattern, CACHE_KEYS } from "@/lib/cache";
import { searchProducts } from "@/lib/search";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

const CACHE_TTL = 120;

export async function GET(request: NextRequest) {
  const rl = await rateLimit(request, { maxRequests: 120 });
  if (!rl.allowed) {
    return NextResponse.json({ success: false, message: "Too many requests" }, { status: 429, headers: rateLimitHeaders(rl) });
  }
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "20")));
    const categoryId = searchParams.get("categoryId");
    const search = searchParams.get("search")?.trim();
    const sort = searchParams.get("sort") || "createdAt";
    const order = searchParams.get("order") || "desc";
    const featured = searchParams.get("featured");
    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");

    const cacheKey = CACHE_KEYS.products(page, `${categoryId}:${search || ""}:${featured || ""}:${minPrice || ""}:${maxPrice || ""}:${sort}:${order}`);

    const cached = await cacheGet<{ products: unknown[]; pagination: unknown }>(cacheKey);
    if (cached) {
      return cachedResponse(cached, "Products fetched from cache", 60);
    }

    // Full-text search when search query is provided
    if (search && search.length >= 2) {
      const { results, total } = await searchProducts(search, {
        limit,
        offset: (page - 1) * limit,
        categoryId: categoryId ? parseInt(categoryId) : undefined,
        minPrice: minPrice ? parseFloat(minPrice) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
        inStock: featured === "true" ? undefined : undefined,
        isFeatured: featured === "true" ? true : undefined,
      });

      const data = {
        products: results,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      };

      await cacheSet(cacheKey, data, CACHE_TTL);
      return cachedResponse(data, "Products fetched", 60);
    }

    // Fallback to regular query when no search term
    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = { isActive: true };

    if (categoryId) where.categoryId = parseInt(categoryId);
    if (featured === "true") where.isFeatured = true;

    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) (where.price as Record<string, number>).gte = parseFloat(minPrice);
      if (maxPrice) (where.price as Record<string, number>).lte = parseFloat(maxPrice);
    }

    const allowedSorts = ["price", "name", "createdAt", "stock"];
    const sortField = allowedSorts.includes(sort) ? sort : "createdAt";
    const sortOrder = order === "asc" ? "asc" : "desc";

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where: where as never,
        select: {
          id: true, name: true, slug: true, sku: true,
          price: true, wholesalePrice: true, imageUrl: true,
          shortDescription: true, stock: true, isFeatured: true, categoryId: true,
          category: { select: { id: true, name: true, slug: true } },
          images: { take: 3, orderBy: { sortOrder: "asc" } },
          createdAt: true,
        },
        skip, take: limit,
        orderBy: { [sortField]: sortOrder },
      }),
      prisma.product.count({ where: where as never }),
    ]);

    const data = { products, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    await cacheSet(cacheKey, data, CACHE_TTL);

    return cachedResponse(data, "Products fetched", 60);
  } catch (error) {
    console.error("Products fetch error:", error);
    return errorResponse("Failed to fetch products");
  }
}

export async function POST() {
  await cacheDelPattern("products:*");
  return successResponse({}, "Products cache cleared");
}
