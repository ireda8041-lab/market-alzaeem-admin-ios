import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { cacheGet, cacheSet, CACHE_KEYS } from "@/lib/cache";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const rl = await rateLimit(request, { maxRequests: 120 });
  if (!rl.allowed) {
    return NextResponse.json({ success: false, message: "Too many requests" }, { status: 429, headers: rateLimitHeaders(rl) });
  }
  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(20, Math.max(1, parseInt(searchParams.get("limit") || "10", 10)));
    const category = searchParams.get("category") || "";
    const skip = (page - 1) * limit;

    const cacheKey = CACHE_KEYS.blog(page, limit, category);
    const cached = await cacheGet(cacheKey);
    if (cached) return successResponse(cached);

    const where = { isPublished: true, ...(category ? { category } : {}) } as const;

    const [posts, total] = await Promise.all([
      prisma.blogPost.findMany({
        where,
        select: { id: true, title: true, slug: true, excerpt: true, imageUrl: true, category: true, tags: true, createdAt: true, views: true },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.blogPost.count({ where }),
    ]);

    const result = { posts, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
    await cacheSet(cacheKey, result, 300);
    return successResponse(result);
  } catch (error) {
    console.error("Blog fetch error:", error);
    return errorResponse("Failed to fetch blog posts");
  }
}
