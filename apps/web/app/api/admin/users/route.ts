import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { hashPassword } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { userCreateSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const role = searchParams.get("role");
    const search = searchParams.get("search");
    const isActive = searchParams.get("isActive");

    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = {};

    if (role) {
      const roles = role.split(",").filter(Boolean);
      if (roles.length === 1) { where.role = roles[0]; }
      else if (roles.length > 1) { where.role = { in: roles } as never; }
    }
    if (isActive !== null) where.isActive = isActive === "true";
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where: where as never,
        select: {
          id: true, name: true, phone: true, email: true, role: true,
          customerType: true, isActive: true, isApprovedB2B: true,
          branchId: true, branch: { select: { id: true, name: true } },
          createdAt: true,
          _count: { select: { orders: true } },
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({ where: where as never }),
    ]);

    const userIds = users.map((u) => u.id);
    const orderAggregates = await prisma.order.groupBy({
      by: ["userId"],
      where: { userId: { in: userIds }, status: { notIn: ["CANCELLED", "REJECTED"] } },
      _sum: { totalAmount: true },
      _max: { createdAt: true },
    });
    const orderMap = new Map(orderAggregates.map((o) => [o.userId, { totalSpent: o._sum.totalAmount || 0, lastOrderDate: o._max.createdAt }]));

    const enrichedUsers = users.map((u) => ({
      ...u,
      totalSpent: orderMap.get(u.id)?.totalSpent || 0,
      lastOrderDate: orderMap.get(u.id)?.lastOrderDate || null,
    }));

    return successResponse({
      users: enrichedUsers,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Users fetch error:", error);
    return errorResponse("Failed to fetch users");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.create")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = userCreateSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { name, phone, email, password, role, branchId } = validation.data;

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) return errorResponse("Phone number already exists", "PHONE_EXISTS", 409);

    const hashedPassword = await hashPassword(password);

    const newUser = await prisma.user.create({
      data: {
        name,
        phone,
        email,
        password: hashedPassword,
        role,
        branchId,
        cart: { create: {} },
      },
      select: {
        id: true, name: true, phone: true, email: true, role: true,
        branchId: true, createdAt: true,
      },
    });

    await createAuditLog("USER_CREATED", "User", String(newUser.id), user.id, null, { name, role });

    return successResponse({ user: newUser }, "User created", 201);
  } catch (error) {
    console.error("User create error:", error);
    return errorResponse("Failed to create user");
  }
}

export async function PATCH(request: NextRequest) {
  const adminUser = await getAuthUser(request);
  if (!adminUser || !hasPermission(adminUser.role, "users.update")) return unauthorizedResponse();

  try {
    const { id, ...data } = await request.json();
    if (!id) return errorResponse("User ID is required");

    if (data.password) {
      data.password = await hashPassword(data.password);
    }

    const updatedUser = await prisma.user.update({
      where: { id },
      data,
      select: { id: true, name: true, phone: true, email: true, role: true, isActive: true },
    });

    await createAuditLog("USER_UPDATED", "User", String(id), adminUser.id, null, data);

    return successResponse({ user: updatedUser }, "User updated");
  } catch (error) {
    console.error("User update error:", error);
    return errorResponse("Failed to update user");
  }
}

export async function DELETE(request: NextRequest) {
  const adminUser = await getAuthUser(request);
  if (!adminUser || !hasPermission(adminUser.role, "users.delete")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const { id } = body;
    if (!id) return errorResponse("User ID is required");

    const targetUser = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!targetUser) return errorResponse("User not found", "NOT_FOUND", 404);
    if (targetUser.role === "SUPER_ADMIN" && adminUser.role !== "SUPER_ADMIN") {
      return errorResponse("Cannot delete super admin");
    }

    await prisma.user.delete({ where: { id } });
    await createAuditLog("USER_DELETED", "User", String(id), adminUser.id, null, { deletedUserId: id });

    return successResponse(null, "User deleted");
  } catch (error) {
    console.error("User delete error:", error);
    return errorResponse("Failed to delete user");
  }
}
