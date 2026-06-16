import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { couponSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "coupons.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const [coupons, total] = await Promise.all([
      prisma.coupon.findMany({
        skip,
        take: limit,
        include: { _count: { select: { orders: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.coupon.count(),
    ]);
    return successResponse({ coupons, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("Coupons fetch error:", error);
    return errorResponse("Failed to fetch coupons");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "coupons.create")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = couponSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const data = { ...validation.data };
    const expiresAt = data.expiresAt ? new Date(data.expiresAt) : undefined;
    const startsAt = data.startsAt ? new Date(data.startsAt) : undefined;
    delete (data as any).expiresAt;
    delete (data as any).startsAt;

    const coupon = await prisma.coupon.create({
      data: {
        code: data.code.toUpperCase(),
        description: data.description,
        discountType: data.discountType,
        discountValue: data.discountValue,
        maxDiscount: data.maxDiscount,
        minOrderAmount: data.minOrderAmount,
        usageLimit: data.usageLimit,
        maxUsesPerUser: data.maxUsesPerUser,
        isActive: data.isActive,
        isFirstOrderOnly: data.isFirstOrderOnly,
        isB2BOnly: data.isB2BOnly,
        applicableProducts: data.applicableProducts || [],
        applicableCategories: data.applicableCategories || [],
        excludedProducts: data.excludedProducts || [],
        excludedCategories: data.excludedCategories || [],
        expiresAt,
        startsAt,
      },
    });

    await createAuditLog("COUPON_CREATED", "Coupon", String(coupon.id), user.id, null, { code: coupon.code });

    return successResponse({ coupon }, "Coupon created", 201);
  } catch (error) {
    console.error("Coupon create error:", error);
    return errorResponse("Failed to create coupon");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "coupons.update")) return unauthorizedResponse();

  try {
    const { id, ...data } = await request.json();
    if (!id) return errorResponse("Coupon ID is required");

    const expiresAt = data.expiresAt ? new Date(data.expiresAt as string) : undefined;

    const coupon = await prisma.coupon.update({
      where: { id },
      data: { ...data, expiresAt },
    });

    await createAuditLog("COUPON_UPDATED", "Coupon", String(id), user.id, null, data);

    return successResponse({ coupon }, "Coupon updated");
  } catch (error) {
    console.error("Coupon update error:", error);
    return errorResponse("Failed to update coupon");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "coupons.delete")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const id = parseInt(searchParams.get("id") || "");

    if (!id) return errorResponse("Coupon ID is required");

    await prisma.coupon.update({ where: { id }, data: { isActive: false } });
    await createAuditLog("COUPON_DELETED", "Coupon", String(id), user.id);

    return successResponse(null, "Coupon deactivated");
  } catch (error) {
    console.error("Coupon delete error:", error);
    return errorResponse("Failed to delete coupon");
  }
}
