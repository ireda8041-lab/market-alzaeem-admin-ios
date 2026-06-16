import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { b2bSettingsSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "b2b.approve")) return unauthorizedResponse();

  try {
    const { userId } = await params;
    const uid = parseInt(userId);
    if (isNaN(uid)) return errorResponse("Invalid user ID");

    const body = await request.json();
    const validation = b2bSettingsSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("فشل التحقق", validation.error.issues);
    }

    const profile = await prisma.b2BProfile.update({
      where: { userId: uid },
      data: validation.data,
    });

    await createAuditLog("B2B_SETTINGS_UPDATED", "B2BProfile", String(profile.id), user.id, null, validation.data);
    return successResponse({ profile }, "تم تحديث إعدادات B2B");
  } catch (error) {
    console.error("B2B settings error:", error);
    return errorResponse("فشل تحديث الإعدادات");
  }
}
