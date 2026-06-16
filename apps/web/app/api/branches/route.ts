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
    const cached = await cacheGet<Record<string, unknown>>(CACHE_KEYS.branches);
    if (cached) return successResponse(cached);

    const branches = await prisma.branch.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        phone: true,
        address: true,
        city: true,
      },
      orderBy: { name: "asc" },
    });

    const data = { branches };
    await cacheSet(CACHE_KEYS.branches, data, 600);

    return successResponse(data);
  } catch (error) {
    console.error("Branches fetch error:", error);
    return errorResponse("Failed to fetch branches");
  }
}
