import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, hashPassword } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminUser = await getAuthUser(request);
  if (!adminUser || !hasPermission(adminUser.role, "users.update")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const userId = parseInt(id, 10);
    const data = await request.json();

    if (data.password) {
      data.password = await hashPassword(data.password);
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data,
      select: { id: true, name: true, phone: true, email: true, role: true, isActive: true },
    });

    await createAuditLog("USER_UPDATED", "User", String(userId), adminUser.id, null, data);

    return successResponse({ user: updatedUser }, "User updated");
  } catch (error) {
    console.error("User update error:", error);
    return errorResponse("Failed to update user");
  }
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const adminUser = await getAuthUser(request);
  if (!adminUser || !hasPermission(adminUser.role, "users.view")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const userId = parseInt(id, 10);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true, name: true, phone: true, email: true, role: true,
        customerType: true, isActive: true, isApprovedB2B: true,
        branchId: true, branch: { select: { id: true, name: true } },
        b2bProfile: true,
        createdAt: true, updatedAt: true,
        _count: { select: { orders: true } },
      },
    });

    if (!user) return errorResponse("User not found", "NOT_FOUND", 404);

    return successResponse({ user });
  } catch (error) {
    console.error("User fetch error:", error);
    return errorResponse("Failed to fetch user");
  }
}
