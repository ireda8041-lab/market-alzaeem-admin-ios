import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ userId: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "b2b.approve")) return unauthorizedResponse();

  try {
    const { userId } = await params;
    const uid = parseInt(userId);
    if (isNaN(uid)) return errorResponse("Invalid user ID");

    await prisma.b2BProfile.deleteMany({ where: { userId: uid } });
    await prisma.user.update({
      where: { id: uid },
      data: { isApprovedB2B: false, customerType: "B2C" },
    });

    await createAuditLog("B2B_REJECTED", "User", userId, user.id);
    return successResponse(null, "تم رفض طلب B2B");
  } catch (error) {
    console.error("B2B reject error:", error);
    return errorResponse("فشل الرفض");
  }
}
