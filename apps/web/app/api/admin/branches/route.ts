import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { branchSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/audit";
import { hasPermission, isAdminRole } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !isAdminRole(user.role)) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const [branches, total] = await Promise.all([
      prisma.branch.findMany({
        skip,
        take: limit,
        include: { _count: { select: { users: true, orders: true, inventory: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.branch.count(),
    ]);
    return successResponse({ branches, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("Branches fetch error:", error);
    return errorResponse("Failed to fetch branches");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "branches.create")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = branchSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const branch = await prisma.branch.create({ data: validation.data });
    await createAuditLog("BRANCH_CREATED", "Branch", String(branch.id), user.id, null, { name: branch.name });

    return successResponse({ branch }, "Branch created", 201);
  } catch (error) {
    console.error("Branch create error:", error);
    return errorResponse("Failed to create branch");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "branches.update")) return unauthorizedResponse();

  try {
    const { id, ...data } = await request.json();
    if (!id) return errorResponse("Branch ID is required");

    const branch = await prisma.branch.update({ where: { id }, data });
    await createAuditLog("BRANCH_UPDATED", "Branch", String(id), user.id, null, data);

    return successResponse({ branch }, "Branch updated");
  } catch (error) {
    console.error("Branch update error:", error);
    return errorResponse("Failed to update branch");
  }
}
