import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "finance.view")) return unauthorizedResponse();

  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = new Date(startOfToday); startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
  const lastMonthStart = new Date(startOfMonth); lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
  const lastMonthEnd = new Date(startOfMonth);

  const thirtyDaysAgo = new Date(); thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const where = { createdAt: { gte: thirtyDaysAgo } };

  const [
    todayStats, yesterdayStats, pendingCount, deliveringCount,
    deliveredMonth, totalRevenue, lastMonthStats, statusBreakdown,
    paymentBreakdown, branchStats, topProducts, dailyTrend,
    newCustomers, lowStock,
  ] = await Promise.all([
    prisma.order.aggregate({ where: { createdAt: { gte: startOfToday }, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true }, _count: true }),
    prisma.order.aggregate({ where: { createdAt: { gte: startOfYesterday, lt: startOfToday }, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true }, _count: true }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.order.count({ where: { status: "OUT_FOR_DELIVERY" } }),
    prisma.order.count({ where: { createdAt: { gte: startOfMonth }, status: "DELIVERED" } }),
    prisma.order.aggregate({ where: { ...where, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true, discountAmount: true, deliveryFee: true }, _count: true }),
    prisma.order.aggregate({ where: { createdAt: { gte: lastMonthStart, lt: lastMonthEnd }, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true }, _count: true }),
    prisma.order.groupBy({ by: ["status"], where, _count: true }),
    prisma.order.groupBy({ by: ["paymentMethod"], where: { ...where, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true } }),
    prisma.order.groupBy({ by: ["branchId"], where: { branchId: { not: null }, createdAt: { gte: thirtyDaysAgo } }, _sum: { totalAmount: true }, _count: true }),
    prisma.$queryRawUnsafe(`SELECT oi."productId", SUM(oi.quantity) as quantity, SUM(oi.total) as total FROM "OrderItem" oi JOIN "Order" o ON oi."orderId" = o.id WHERE o.status NOT IN ('CANCELLED','REJECTED') AND o."createdAt" >= NOW() - INTERVAL '30 days' GROUP BY oi."productId" ORDER BY total DESC LIMIT 8`) as Promise<Array<{ productId: number; quantity: number; total: number }>>,
    prisma.$queryRawUnsafe(`SELECT DATE(o."createdAt") as date, COUNT(*)::int as orders, COALESCE(SUM(o."totalAmount"),0) as revenue FROM "Order" o WHERE o.status NOT IN ('CANCELLED','REJECTED') AND o."createdAt" >= NOW() - INTERVAL '30 days' GROUP BY DATE(o."createdAt") ORDER BY date ASC`) as Promise<Array<{ date: string; orders: number; revenue: number }>>,
    prisma.user.count({ where: { createdAt: { gte: startOfMonth }, customerType: { in: ["B2C", "B2B"] } } }),
    prisma.$queryRawUnsafe(`SELECT id, name, stock FROM "Product" WHERE "isActive" = true AND stock <= "minStockAlert" ORDER BY stock ASC LIMIT 10`) as Promise<Array<{ id: number; name: string; stock: number }>>,
  ]);

  const branchNames = await prisma.branch.findMany({ where: { id: { in: branchStats.map(b => b.branchId!).filter(Boolean) } }, select: { id: true, name: true } });
  const branchMap = new Map(branchNames.map(b => [b.id, b.name]));

  const productNames = await prisma.product.findMany({ where: { id: { in: topProducts.map(p => p.productId) } }, select: { id: true, name: true, price: true, costPrice: true } });
  const productMap = new Map(productNames.map(p => [p.id, p]));

  const lastMonthOrders = lastMonthStats._count;
  const lastMonthRev = lastMonthStats._sum.totalAmount || 0;

  return successResponse({
    summary: {
      todaySales: todayStats._sum.totalAmount || 0,
      todayOrders: todayStats._count,
      yesterdaySales: yesterdayStats._sum.totalAmount || 0,
      pending: pendingCount,
      delivering: deliveringCount,
      delivered: deliveredMonth,
      totalRevenue: totalRevenue._sum.totalAmount || 0,
      totalOrders: totalRevenue._count,
      lastMonthRevenue: lastMonthRev,
      lastMonthOrders,
      lastMonthAvgOrder: lastMonthOrders > 0 ? lastMonthRev / lastMonthOrders : 0,
      newCustomers,
      totalDiscounts: totalRevenue._sum.discountAmount || 0,
      totalDeliveryFees: totalRevenue._sum.deliveryFee || 0,
    },
    ordersByStatus: statusBreakdown,
    ordersByPayment: paymentBreakdown,
    branches: branchStats.map(b => ({ id: b.branchId, name: branchMap.get(b.branchId!) || "Unknown", revenue: b._sum.totalAmount || 0, orders: b._count })),
    topProducts: topProducts.map(p => ({ id: p.productId, name: productMap.get(p.productId)?.name || "Unknown", quantity: Number(p.quantity), revenue: Number(p.total) })),
    dailySales: dailyTrend,
    lowStockProducts: lowStock,
  });
}
