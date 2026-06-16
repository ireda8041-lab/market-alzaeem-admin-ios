import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission, getRolePermissions } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "finance.view")) return unauthorizedResponse();

  const { searchParams } = new URL(request.url);
  let dateFrom = searchParams.get("dateFrom");
  let dateTo = searchParams.get("dateTo");
  const branchId = searchParams.get("branchId");

  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const startOfYesterday = new Date(startOfToday); startOfYesterday.setDate(startOfYesterday.getDate() - 1);
  const startOfMonth = new Date(); startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
  const lastMonthStart = new Date(startOfMonth); lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);
  const lastMonthEnd = new Date(startOfMonth);

  const oneYearAgo = new Date(); oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

  const where: Record<string, unknown> = {};
  where.createdAt = {};
  if (dateFrom) {
    (where.createdAt as Record<string, string>).gte = dateFrom;
  } else {
    (where.createdAt as Record<string, string>).gte = oneYearAgo.toISOString();
  }
  if (dateTo) {
    (where.createdAt as Record<string, string>).lte = dateTo + "T23:59:59.999Z";
  }
  if (branchId) where.branchId = parseInt(branchId);

  const [
    totalRevenue, todayStats, yesterdayStats, lastMonthStats,
    statusBreakdown, paymentBreakdown, branchStats, b2cVsB2b,
    topProducts, couponStats, dailyTrend,
    topCustomers, topB2b, categorySales, deliveryStats, paidVsUnpaid,     refunds, loyaltyStats, totalTaxCollected, cancelledCount,
  ] = await Promise.all([
    prisma.order.aggregate({ where: { ...where, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true, discountAmount: true, deliveryFee: true, subtotal: true }, _count: true }),
    prisma.order.aggregate({ where: { createdAt: { gte: startOfToday }, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true }, _count: true }),
    prisma.order.aggregate({ where: { createdAt: { gte: startOfYesterday, lt: startOfToday }, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true }, _count: true }),
    prisma.order.aggregate({ where: { createdAt: { gte: lastMonthStart, lt: lastMonthEnd }, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true }, _count: true }),
    prisma.order.groupBy({ by: ["status"], _count: true, _sum: { totalAmount: true } }),
    prisma.order.groupBy({ by: ["paymentMethod"], _count: true, _sum: { totalAmount: true } }),
    prisma.order.groupBy({ by: ["branchId"], where: { branchId: { not: null } }, _sum: { totalAmount: true, deliveryFee: true }, _count: true }),
    prisma.$queryRawUnsafe(`SELECT u."customerType" as type, COUNT(*)::int as count, COALESCE(SUM(o."totalAmount"),0) as revenue FROM "User" u JOIN "Order" o ON u.id = o."userId" WHERE o.status NOT IN ('CANCELLED','REJECTED') GROUP BY u."customerType"`) as Promise<Array<{ type: string; count: number; revenue: number }>>,
    prisma.orderItem.groupBy({ by: ["productId"], _sum: { quantity: true, total: true }, orderBy: { _sum: { total: "desc" } }, take: 8 }),
    prisma.$queryRawUnsafe(`SELECT c.code, c."discountType", c."discountValue", COUNT(o.id)::int as used, COALESCE(SUM(o."discountAmount"),0) as discounted FROM "Coupon" c LEFT JOIN "Order" o ON c.id = o."couponId" AND o.status NOT IN ('CANCELLED','REJECTED') GROUP BY c.id ORDER BY used DESC`) as Promise<Array<{ code: string; discountType: string; discountValue: number; used: number; discounted: number }>>,
    prisma.$queryRawUnsafe(`SELECT DATE(o."createdAt") as date, COUNT(*)::int as orders, COALESCE(SUM(o."totalAmount"),0) as revenue FROM "Order" o WHERE o.status NOT IN ('CANCELLED','REJECTED') AND o."createdAt" >= NOW() - INTERVAL '30 days' GROUP BY DATE(o."createdAt") ORDER BY date ASC`) as Promise<Array<{ date: string; orders: number; revenue: number }>>,
    prisma.$queryRawUnsafe(`SELECT u.id, u.name, u.phone, u."customerType", COUNT(o.id)::int as "orderCount", COALESCE(SUM(o."totalAmount"),0) as "totalSpent" FROM "User" u JOIN "Order" o ON u.id = o."userId" WHERE o.status NOT IN ('CANCELLED','REJECTED') GROUP BY u.id ORDER BY "totalSpent" DESC LIMIT 10`) as Promise<Array<{ id: number; name: string; phone: string; customerType: string; orderCount: number; totalSpent: number }>>,
    prisma.$queryRawUnsafe(`SELECT u.id, u.name, bp."companyName", COUNT(o.id)::int as "orderCount", COALESCE(SUM(o."totalAmount"),0) as "totalSpent", bp."creditLimit", bp."currentCreditUsed" FROM "User" u JOIN "B2BProfile" bp ON u.id = bp."userId" JOIN "Order" o ON u.id = o."userId" WHERE o.status NOT IN ('CANCELLED','REJECTED') GROUP BY u.id, bp.id ORDER BY "totalSpent" DESC LIMIT 10`) as Promise<Array<{ id: number; name: string; companyName: string; orderCount: number; totalSpent: number; creditLimit: number; currentCreditUsed: number }>>,
    prisma.$queryRawUnsafe(`SELECT c.id, c.name, COUNT(oi.id)::int as sold, COALESCE(SUM(oi.total),0) as revenue FROM "Category" c JOIN "Product" p ON c.id = p."categoryId" JOIN "OrderItem" oi ON p.id = oi."productId" JOIN "Order" o ON oi."orderId" = o.id WHERE o.status NOT IN ('CANCELLED','REJECTED') GROUP BY c.id ORDER BY revenue DESC`) as Promise<Array<{ id: number; name: string; sold: number; revenue: number }>>,
    prisma.$queryRawUnsafe(`SELECT u.name, COUNT(o.id)::int as deliveries, COUNT(o.id) FILTER (WHERE o.status = 'DELIVERED')::int as completed, COUNT(o.id) FILTER (WHERE o.status = 'OUT_FOR_DELIVERY')::int as active FROM "User" u JOIN "Order" o ON u.id = o."deliveryAgentId" WHERE o."deliveryAgentId" IS NOT NULL GROUP BY u.id`) as Promise<Array<{ name: string; deliveries: number; completed: number; active: number }>>,
    prisma.order.groupBy({ by: ["paymentStatus"], _count: true, _sum: { totalAmount: true } }),
    prisma.order.aggregate({ where: { paymentStatus: "REFUNDED" }, _sum: { totalAmount: true }, _count: true }),
    searchParams.get("includeLoyalty") === "true" ? Promise.all([
      prisma.wallet.aggregate({ _sum: { lifetimePoints: true, balance: true }, _count: true }),
      prisma.walletTransaction.aggregate({ where: { type: "REFERRAL_REWARD" }, _count: true }),
    ]) : Promise.resolve([null, null]),
    prisma.order.aggregate({ where: { ...where, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { taxAmount: true } }),
    prisma.order.count({ where: { ...where, status: "CANCELLED" } }),
  ]);

  const branchNames = await prisma.branch.findMany({ where: { id: { in: branchStats.map(b => b.branchId!).filter(Boolean) } }, select: { id: true, name: true } });
  const branchMap = new Map(branchNames.map(b => [b.id, b.name]));

  const productNames = await prisma.product.findMany({ where: { id: { in: topProducts.map(p => p.productId) } }, select: { id: true, name: true, price: true, costPrice: true } });
  const productMap = new Map(productNames.map(p => [p.id, p]));

  const grossProfit = topProducts.reduce((sum, p) => {
    const prod = productMap.get(p.productId);
    return sum + (p._sum.total || 0) - ((prod?.costPrice || 0) * (p._sum.quantity || 0));
  }, 0);

  const [totalCustomers, pendingB2B, newCustomersMonth] = await Promise.all([
    prisma.user.count({ where: { customerType: { in: ["B2C", "B2B"] } } }),
    prisma.user.count({ where: { customerType: "B2B", isApprovedB2B: false } }),
    prisma.user.count({ where: { createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1) }, customerType: { in: ["B2C", "B2B"] } } }),
  ]);

  return successResponse({
    summary: {
      totalRevenue: totalRevenue._sum.totalAmount || 0,
      totalOrders: totalRevenue._count,
      todaySales: todayStats._sum.totalAmount || 0,
      todayOrders: todayStats._count,
      yesterdaySales: yesterdayStats._sum.totalAmount || 0,
      yesterdayOrders: yesterdayStats._count,
      lastMonthRevenue: lastMonthStats._sum.totalAmount || 0,
      lastMonthOrders: lastMonthStats._count,
      totalDiscounts: totalRevenue._sum.discountAmount || 0,
      totalDeliveryFees: totalRevenue._sum.deliveryFee || 0,
      pending: statusBreakdown.find(s => s.status === "PENDING")?._count || 0,
      delivering: statusBreakdown.find(s => s.status === "OUT_FOR_DELIVERY")?._count || 0,
      delivered: statusBreakdown.find(s => s.status === "DELIVERED")?._count || 0,
      cancelled: cancelledCount,
      refunded: refunds._sum.totalAmount || 0,
      refundCount: refunds._count,
      totalTaxCollected: totalTaxCollected._sum.taxAmount || 0,
      estimatedGrossProfit: grossProfit > 0 ? grossProfit : 0,
      totalCustomers,
      newCustomers: newCustomersMonth,
      pendingB2B,
      lowStockProducts: 0,
    },
    ordersByStatus: statusBreakdown,
    ordersByPayment: paymentBreakdown,
    branches: branchStats.map(b => ({ id: b.branchId, name: branchMap.get(b.branchId!) || "Unknown", revenue: b._sum.totalAmount || 0, deliveryFees: b._sum.deliveryFee || 0, orders: b._count })),
    b2cVsB2b,
    topProducts: topProducts.map(p => ({ id: p.productId, name: productMap.get(p.productId)?.name || "Unknown", price: productMap.get(p.productId)?.price, quantity: p._sum.quantity, revenue: p._sum.total })),
    couponUsage: couponStats,
    dailySales: dailyTrend,
    topCustomers,
    topB2b,
    categorySales,
    deliveryAgents: deliveryStats,
    paidVsUnpaid,
    ...(searchParams.get("includeLoyalty") === "true" && loyaltyStats?.[0] ? {
      totalWallets: (loyaltyStats[0] as any)._count,
      totalPoints: (loyaltyStats[0] as any)._sum?.lifetimePoints || 0,
      totalCashback: (loyaltyStats[0] as any)._sum?.balance || 0,
      totalReferrals: (loyaltyStats[1] as any)?._count || 0,
    } : {}),
  });
}
