import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

const SETTING_DEFAULTS: Record<string, { group: string; default: unknown }> = {
  name: { group: "store", default: "ماركت الزعيم" },
  currency: { group: "store", default: "EGP" },
  tax_percentage: { group: "store", default: 14 },
  delivery_fee: { group: "store", default: 0 },
  min_order_amount: { group: "store", default: 0 },
  b2b_min_order_amount: { group: "store", default: 500 },
  email: { group: "store", default: "" },
  phone: { group: "store", default: "" },
  address: { group: "store", default: "" },
  description: { group: "store", default: "" },
  hero_title: { group: "cms", default: "ماركت الزعيم" },
  hero_subtitle: { group: "cms", default: "تسوق أفضل المنتجات بأفضل الأسعار" },
  hero_banner: { group: "cms", default: "" },
  hero_banners: { group: "cms", default: [] },
  about_us: { group: "cms", default: "" },
  contact_phone: { group: "cms", default: "" },
  whatsapp: { group: "cms", default: "" },
  facebook: { group: "cms", default: "" },
  instagram: { group: "cms", default: "" },
  tiktok: { group: "cms", default: "" },
  twitter: { group: "cms", default: "" },
  seo_title: { group: "seo", default: "ماركت الزعيم - متجر تسوق أونلاين" },
  seo_description: { group: "seo", default: "" },
  seo_keywords: { group: "seo", default: "" },
  seo_og_image: { group: "seo", default: "" },
  sound_enabled: { group: "notifications", default: true },
  ringing_duration: { group: "notifications", default: 30 },
  maintenance_mode: { group: "notifications", default: false },
};

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) {
    return unauthorizedResponse();
  }

  try {
    const settings = await prisma.setting.findMany();

    const grouped: Record<string, Record<string, unknown>> = {};

    for (const s of settings) {
      const g = s.group || "store";
      if (!grouped[g]) grouped[g] = {};
      grouped[g][s.key] = s.value;
    }

    for (const [key, def] of Object.entries(SETTING_DEFAULTS)) {
      if (!grouped[def.group]) grouped[def.group] = {};
      if (!(key in grouped[def.group])) {
        grouped[def.group][key] = def.default;
      }
    }

    return successResponse(grouped);
  } catch (error) {
    console.error("Admin settings fetch error:", error);
    return errorResponse("Failed to fetch settings");
  }
}

async function handleUpdate(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) {
    return unauthorizedResponse();
  }

  try {
    const body = await request.json();
    const entries: { key: string; value: unknown; group: string }[] = [];

    for (const [group, settings] of Object.entries(body)) {
      if (settings && typeof settings === "object") {
        for (const [key, value] of Object.entries(settings as Record<string, unknown>)) {
          entries.push({ key, value, group });
        }
      }
    }

    for (const entry of entries) {
      await prisma.setting.upsert({
        where: { key: entry.key },
        update: { value: entry.value as object, group: entry.group },
        create: { key: entry.key, value: entry.value as object, group: entry.group },
      });
    }

    if (entries.length > 0) {
      await prisma.auditLog.create({
        data: {
          action: "SETTINGS_UPDATE",
          entity: "Settings",
          newValue: entries as unknown as object,
          userId: user.id,
        },
      });
    }

    return successResponse(null, "تم تحديث الإعدادات بنجاح");
  } catch (error) {
    console.error("Admin settings update error:", error);
    return errorResponse("فشل تحديث الإعدادات");
  }
}

export const PUT = handleUpdate;
export const PATCH = handleUpdate;
