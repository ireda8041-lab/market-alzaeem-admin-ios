import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { settingSchema } from "@/lib/validations";
import { hasPermission } from "@/lib/rbac";
import { cacheGet, cacheSet, cacheDel, CACHE_KEYS } from "@/lib/cache";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const group = searchParams.get("group") || "general";

  try {
    const cacheKey = CACHE_KEYS.settings(group);
    const cached = await cacheGet(cacheKey);
    if (cached) return successResponse({ settings: cached });

    const where: Record<string, unknown> = {};
    if (group) where.group = group;

    const settings = await prisma.setting.findMany({ where: where as never });

    const settingsMap: Record<string, unknown> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    await cacheSet(cacheKey, settingsMap, 600);
    return successResponse({ settings: settingsMap });
  } catch (error) {
    console.error("Settings fetch error:", error);
    return errorResponse("Failed to fetch settings");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const settings = body.settings || body;

    const entries = Array.isArray(settings) ? settings : Object.entries(settings).map(([key, value]) => ({
      key,
      value,
      group: body.group,
    }));

    const updatedGroups = new Set<string>();
    for (const entry of entries) {
      const validation = settingSchema.safeParse(entry);
      if (!validation.success) continue;

      await prisma.setting.upsert({
        where: { key: entry.key },
        update: { value: entry.value as object, group: entry.group },
        create: { key: entry.key, value: entry.value as object, group: entry.group },
      });
      if (entry.group) updatedGroups.add(entry.group);
    }

    for (const g of updatedGroups) {
      await cacheDel(CACHE_KEYS.settings(g));
    }

    return successResponse(null, "Settings updated");
  } catch (error) {
    console.error("Settings update error:", error);
    return errorResponse("Failed to update settings");
  }
}
