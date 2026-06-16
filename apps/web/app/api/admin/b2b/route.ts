import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { b2bApplicationSchema, b2bSettingsSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "b2b.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status"); // "pending", "approved", "rejected"

    const where: Record<string, unknown> = {};
    if (status === "pending") {
      where.isApprovedB2B = false;
      where.b2bProfile = { isNot: null };
    } else if (status === "approved") {
      where.isApprovedB2B = true;
    }

    const b2bUsers = await prisma.user.findMany({
      where: { ...where, customerType: "B2B" },
      include: {
        b2bProfile: true,
        _count: { select: { orders: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return successResponse({ b2bUsers });
  } catch (error) {
    console.error("B2B fetch error:", error);
    return errorResponse("Failed to fetch B2B users");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { userId, action, ...settings } = await request.json();
    if (!userId) return errorResponse("User ID is required");

    if (action === "approve") {
      if (!hasPermission(user.role, "b2b.approve")) return unauthorizedResponse();

      await prisma.user.update({
        where: { id: userId },
        data: { isApprovedB2B: true },
      });

      await createAuditLog("B2B_APPROVED", "User", String(userId), user.id);
      return successResponse(null, "B2B account approved");
    }

    if (action === "reject") {
      if (!hasPermission(user.role, "b2b.approve")) return unauthorizedResponse();

      await prisma.b2BProfile.deleteMany({ where: { userId } });
      await prisma.user.update({
        where: { id: userId },
        data: { isApprovedB2B: false, customerType: "B2C" },
      });

      await createAuditLog("B2B_REJECTED", "User", String(userId), user.id);
      return successResponse(null, "B2B application rejected");
    }

    if (Object.keys(settings).length > 0 && hasPermission(user.role, "b2b.approve")) {
      const validation = b2bSettingsSchema.safeParse(settings);
      if (!validation.success) {
        return validationErrorResponse("Validation failed", validation.error.issues);
      }

      const profile = await prisma.b2BProfile.update({
        where: { userId },
        data: validation.data,
      });

      await createAuditLog("B2B_SETTINGS_UPDATED", "B2BProfile", String(profile.id), user.id, null, validation.data);
      return successResponse({ profile }, "B2B settings updated");
    }

    return errorResponse("Invalid action");
  } catch (error) {
    console.error("B2B update error:", error);
    return errorResponse("Failed to update B2B");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "b2b.approve")) return unauthorizedResponse();

  try {
    const { userId } = await request.json();
    if (!userId) return errorResponse("User ID is required");

    await prisma.b2BProfile.deleteMany({ where: { userId } });
    await prisma.user.update({
      where: { id: userId },
      data: { isApprovedB2B: false, customerType: "B2C" },
    });

    await createAuditLog("B2B_DELETED", "User", String(userId), user.id);
    return successResponse(null, "B2B profile removed");
  } catch (error) {
    console.error("B2B delete error:", error);
    return errorResponse("Failed to delete B2B profile");
  }
}
