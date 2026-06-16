import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";

const DEFAULT_LOYALTY_SETTINGS = {
  pointsPerKwd: 10,
  bronzeCashback: 0.005,
  silverCashback: 0.01,
  goldCashback: 0.02,
  platinumCashback: 0.035,
  bronzeThreshold: 0,
  silverThreshold: 500,
  goldThreshold: 2000,
  platinumThreshold: 5000,
  referralReward: 100,
  minPointsRedeem: 100,
  isActive: true,
};

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  const settings = await prisma.setting.findUnique({ where: { key: "loyalty" } });
  return successResponse({ settings: settings?.value || DEFAULT_LOYALTY_SETTINGS });
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const existing = await prisma.setting.findUnique({ where: { key: "loyalty" } });

    const updated = await prisma.setting.upsert({
      where: { key: "loyalty" },
      create: { key: "loyalty", value: { ...DEFAULT_LOYALTY_SETTINGS, ...body }, group: "loyalty" },
      update: { value: { ...existing?.value as any, ...body } },
    });

    await createAuditLog("LOYALTY_SETTINGS_UPDATED", "Setting", "loyalty", user.id, existing?.value, updated.value);
    return successResponse({ settings: updated.value }, "Loyalty settings updated");
  } catch (error) {
    return errorResponse("Failed to update loyalty settings");
  }
}
