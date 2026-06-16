import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, hashPassword } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";
import { z } from "zod";

const createAgentSchema = z.object({
  name: z.string().min(2),
  phone: z.string().min(8),
  email: z.string().email().optional().nullable(),
  password: z.string().min(6),
  branchId: z.number().int().positive().optional().nullable(),
});

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const search = searchParams.get("search");
    const isActive = searchParams.get("isActive");

    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = { role: "DELIVERY_AGENT" };

    if (isActive !== null) where.isActive = isActive === "true";
    if (search) {
      where.OR = [
        { name: { contains: search, mode: "insensitive" } },
        { phone: { contains: search, mode: "insensitive" } },
      ];
    }

    const todayStart = new Date(new Date().setHours(0, 0, 0, 0));

    const [agents, total] = await Promise.all([
      prisma.user.findMany({
        where: where as never,
        select: {
          id: true, name: true, phone: true, email: true, role: true,
          isActive: true, branchId: true,
          branch: { select: { id: true, name: true } },
          createdAt: true,
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.user.count({ where: where as never }),
    ]);

    const agentIds = agents.map((a) => a.id);

    const [orderCounts, activeDeliveries, totalDeliveries, todayDeliveries, balanceOrders] = await Promise.all([
      prisma.order.groupBy({
        by: ["deliveryAgentId"],
        where: { deliveryAgentId: { in: agentIds } },
        _count: { id: true },
        _sum: { totalAmount: true },
      }),
      prisma.order.groupBy({
        by: ["deliveryAgentId"],
        where: { deliveryAgentId: { in: agentIds }, status: "OUT_FOR_DELIVERY" },
        _count: { id: true },
      }),
      prisma.order.groupBy({
        by: ["deliveryAgentId"],
        where: { deliveryAgentId: { in: agentIds }, status: "DELIVERED" },
        _count: { id: true },
      }),
      prisma.order.groupBy({
        by: ["deliveryAgentId"],
        where: { deliveryAgentId: { in: agentIds }, status: "DELIVERED", updatedAt: { gte: todayStart } },
        _count: { id: true },
      }),
      prisma.order.groupBy({
        by: ["deliveryAgentId"],
        where: { deliveryAgentId: { in: agentIds }, status: "DELIVERED", paymentMethod: "CASH_ON_DELIVERY" },
        _sum: { totalAmount: true },
      }),
    ]);

    const orderMap = new Map(orderCounts.map((o) => [o.deliveryAgentId, { total: o._count.id, revenue: o._sum.totalAmount || 0 }]));
    const activeMap = new Map(activeDeliveries.map((o) => [o.deliveryAgentId, o._count.id]));
    const deliveredMap = new Map(totalDeliveries.map((o) => [o.deliveryAgentId, o._count.id]));
    const todayMap = new Map(todayDeliveries.map((o) => [o.deliveryAgentId, o._count.id]));
    const balanceMap = new Map(balanceOrders.map((o) => [o.deliveryAgentId, o._sum.totalAmount || 0]));

    const enrichedAgents = agents.map((a) => ({
      ...a,
      totalOrders: orderMap.get(a.id)?.total || 0,
      totalRevenue: orderMap.get(a.id)?.revenue || 0,
      activeDeliveries: activeMap.get(a.id) || 0,
      completedDeliveries: deliveredMap.get(a.id) || 0,
      todayDeliveries: todayMap.get(a.id) || 0,
      outstandingBalance: balanceMap.get(a.id) || 0,
    }));

    const [totalOutstanding] = await Promise.all([
      prisma.order.aggregate({
        where: { status: "DELIVERED", paymentMethod: "CASH_ON_DELIVERY", deliveryAgentId: { not: null } },
        _sum: { totalAmount: true },
      }),
    ]);

    const stats = {
      totalAgents: await prisma.user.count({ where: { role: "DELIVERY_AGENT" } }),
      activeAgents: await prisma.user.count({ where: { role: "DELIVERY_AGENT", isActive: true } }),
      onDelivery: await prisma.order.count({ where: { status: "OUT_FOR_DELIVERY", deliveryAgentId: { not: null } } }),
      deliveredToday: await prisma.order.count({
        where: { status: "DELIVERED", deliveryAgentId: { not: null }, updatedAt: { gte: todayStart } },
      }),
      totalOutstandingBalance: totalOutstanding._sum.totalAmount || 0,
    };

    return successResponse({
      agents: enrichedAgents,
      stats,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Delivery agents fetch error:", error);
    return errorResponse("Failed to fetch delivery agents");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.create")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = createAgentSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { name, phone, email, password, branchId } = validation.data;

    const existing = await prisma.user.findUnique({ where: { phone } });
    if (existing) return errorResponse("رقم الجوال موجود بالفعل", "PHONE_EXISTS", 409);

    const hashedPassword = await hashPassword(password);

    const newAgent = await prisma.user.create({
      data: {
        name, phone, email, password: hashedPassword,
        role: "DELIVERY_AGENT",
        branchId,
        cart: { create: {} },
      },
      select: { id: true, name: true, phone: true, role: true, isActive: true, branchId: true, createdAt: true },
    });

    await createAuditLog("USER_CREATED", "User", String(newAgent.id), user.id, null, { name, role: "DELIVERY_AGENT" });
    return successResponse({ agent: newAgent }, "تم إضافة المندوب", 201);
  } catch (error) {
    console.error("Delivery agent create error:", error);
    return errorResponse("فشل إضافة المندوب");
  }
}
