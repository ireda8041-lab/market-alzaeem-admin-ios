import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission, getRolePermissions } from "@/lib/rbac";
import type { Role } from "@prisma/client";
import { createAuditLog } from "@/lib/audit";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const dbPermissions = await prisma.rolePermission.findMany({
      include: { permission: true },
    });

    const dbMap: Record<string, string[]> = {};
    for (const rp of dbPermissions) {
      if (!dbMap[rp.role]) dbMap[rp.role] = [];
      dbMap[rp.role].push(rp.permission.name);
    }

    const roles = ["SUPER_ADMIN", "ADMIN", "MANAGER", "BRANCH_MANAGER", "ACCOUNTANT",
      "INVENTORY_MANAGER", "DELIVERY_MANAGER", "DELIVERY_AGENT", "SALES_REP", "CUSTOMER", "B2B_CUSTOMER"];

    const allPermissions = await prisma.permission.findMany({ orderBy: { name: "asc" } });
    const defaultPerms = Object.fromEntries(roles.map(r => [r, getRolePermissions(r as Role)]));

    const roleData = roles.map(role => ({
      role,
      dbPermissions: dbMap[role] || [],
      defaultPermissions: defaultPerms[role] || [],
      mergedPermissions: [...new Set([...(dbMap[role] || []), ...(defaultPerms[role] || [])])],
    }));

    return successResponse({ roles: roleData, allPermissions });
  } catch (error) {
    console.error("Roles fetch error:", error);
    return errorResponse("Failed to fetch roles");
  }
}

export async function PUT(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const { role, permissions: newPerms } = await request.json();
    if (!role || !Array.isArray(newPerms)) {
      return errorResponse("Role and permissions array required");
    }

    const existingPerms = await prisma.permission.findMany({
      where: { name: { in: newPerms } },
    });
    const existingNames = new Set(existingPerms.map(p => p.name));

    const missing = newPerms.filter((p: string) => !existingNames.has(p));
    if (missing.length > 0) {
      await prisma.permission.createMany({
        data: missing.map((name: string) => ({ name, description: name })),
        skipDuplicates: true,
      });
    }

    await prisma.rolePermission.deleteMany({ where: { role } });

    const allPerms = await prisma.permission.findMany({
      where: { name: { in: newPerms } },
    });

    if (allPerms.length > 0) {
      await prisma.rolePermission.createMany({
        data: allPerms.map(p => ({ role, permissionId: p.id })),
      });
    }

    await createAuditLog("ROLE_UPDATED", "Role", role, user.id, null, { permissions: newPerms });

    return successResponse({ role, permissions: newPerms }, "Role updated");
  } catch (error) {
    console.error("Role update error:", error);
    return errorResponse("Failed to update role");
  }
}
