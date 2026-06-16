import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { cachedResponse, errorResponse } from "@/lib/api-response";
import { cacheGet, cacheSet, CACHE_KEYS } from "@/lib/cache";

export async function GET(request: NextRequest) {
  try {
    const cached = await cacheGet<{ zones: unknown[] }>(CACHE_KEYS.deliveryZones);
    if (cached) return cachedResponse(cached, "Zones fetched from cache", 120);

    const zones = await prisma.deliveryZone.findMany({
      where: { isActive: true },
      select: { id: true, name: true, city: true, areas: true, deliveryFee: true, minOrder: true, estimatedDays: true },
      orderBy: { name: "asc" },
    });

    const data = { zones };
    await cacheSet(CACHE_KEYS.deliveryZones, data, 300);

    return cachedResponse(data, "Delivery zones fetched", 120);
  } catch (error) {
    console.error("Delivery zones fetch error:", error);
    return errorResponse("Failed to fetch delivery zones");
  }
}
