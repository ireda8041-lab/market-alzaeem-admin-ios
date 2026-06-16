import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/api-response";
import { orderStatusSchema } from "@/lib/validations";
import { sendOrderStatusNotification } from "@/lib/notifications";
import { createAuditLog } from "@/lib/audit";
import { ORDER_ACTION_ROLES } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !ORDER_ACTION_ROLES.includes(user.role as never)) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const status = searchParams.get("status");
    const branchId = searchParams.get("branchId");
    const search = searchParams.get("search");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const paymentMethod = searchParams.get("paymentMethod");
    const paymentStatus = searchParams.get("paymentStatus");
    const customerType = searchParams.get("customerType");
    const userId = searchParams.get("userId");
    const couponId = searchParams.get("couponId");

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (status) {
      where.status = status;
    }

    if (branchId) {
      where.branchId = parseInt(branchId);
    }

    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: "insensitive" } },
        { user: { phone: { contains: search, mode: "insensitive" } } },
      ];
    }

    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) (where.createdAt as Record<string, string>).gte = dateFrom;
      if (dateTo) (where.createdAt as Record<string, string>).lte = dateTo + "T23:59:59.999Z";
    }

    if (paymentMethod) {
      where.paymentMethod = paymentMethod;
    }

    if (paymentStatus) {
      where.paymentStatus = paymentStatus;
    }

    if (customerType) {
      where.user = { ...(where.user as object || {}), customerType };
    }

    if (userId) {
      where.userId = parseInt(userId);
    }

    if (couponId) {
      where.couponId = parseInt(couponId);
    }

    if (user.branchId && !["SUPER_ADMIN", "ADMIN"].includes(user.role)) {
      where.branchId = user.branchId;
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: where as never,
        include: {
          user: { select: { id: true, name: true, phone: true, customerType: true } },
          branch: { select: { id: true, name: true } },
          items: {
            select: { id: true, quantity: true, price: true, total: true },
          },
          _count: { select: { items: true } },
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.count({ where: where as never }),
    ]);

    return successResponse({
      orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Admin orders fetch error:", error);
    return errorResponse("Failed to fetch orders");
  }
}
