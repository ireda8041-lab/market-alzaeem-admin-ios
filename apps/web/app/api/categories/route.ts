import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cachedResponse, errorResponse } from "@/lib/api-response";
import { cacheGet, cacheSet, CACHE_KEYS } from "@/lib/cache";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

const CACHE_TTL = 300;

export async function GET(request: NextRequest) {
  const rl = await rateLimit(request, { maxRequests: 120 });
  if (!rl.allowed) {
    return NextResponse.json({ success: false, message: "Too many requests" }, { status: 429, headers: rateLimitHeaders(rl) });
  }
  try {
    const cached = await cacheGet<{ categories: unknown[] }>(CACHE_KEYS.categories);
    if (cached) {
      return cachedResponse(cached, "Categories fetched from cache", 120);
    }

    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        imageUrl: true,
        description: true,
        _count: { select: { products: { where: { isActive: true } } } },
      },
    });

    const data = { categories };
    await cacheSet(CACHE_KEYS.categories, data, CACHE_TTL);

    return cachedResponse(data, "Categories fetched", 120);
  } catch (error) {
    console.error("Categories fetch error:", error);
    return errorResponse("Failed to fetch categories");
  }
}
