import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { categorySchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "categories.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const [categories, total] = await Promise.all([
      prisma.category.findMany({
        skip,
        take: limit,
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { products: true } } },
      }),
      prisma.category.count(),
    ]);
    return successResponse({ categories, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("Admin categories fetch error:", error);
    return errorResponse("Failed to fetch categories");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "categories.create")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = categorySchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const data = validation.data;
    let slug = data.slug || data.name.toLowerCase().replace(/[^a-z0-9\u0600-\u06FF]+/g, "-").replace(/^-+|-+$/g, "");

    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) slug = `${slug}-${Date.now()}`;

    const category = await prisma.category.create({
      data: { ...data, slug },
    });

    await createAuditLog("CATEGORY_CREATED", "Category", String(category.id), user.id, null, { name: category.name });

    return successResponse({ category }, "Category created", 201);
  } catch (error) {
    console.error("Admin category create error:", error);
    return errorResponse("Failed to create category");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "categories.update")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const { id, ...data } = body;

    if (!id) return errorResponse("Category ID is required");

    const category = await prisma.category.update({
      where: { id },
      data,
    });

    await createAuditLog("CATEGORY_UPDATED", "Category", String(id), user.id, null, data);

    return successResponse({ category }, "Category updated");
  } catch (error) {
    console.error("Admin category update error:", error);
    return errorResponse("Failed to update category");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "categories.delete")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const id = parseInt(searchParams.get("id") || "");

    if (!id) return errorResponse("Category ID is required");

    await prisma.category.update({ where: { id }, data: { isActive: false } });

    await createAuditLog("CATEGORY_DELETED", "Category", String(id), user.id);

    return successResponse(null, "Category deactivated");
  } catch (error) {
    console.error("Admin category delete error:", error);
    return errorResponse("Failed to delete category");
  }
}
