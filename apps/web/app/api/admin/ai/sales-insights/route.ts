import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "reports.view")) return unauthorizedResponse();

  try {
    const [totalRevenue, todayStats, statusBreakdown, topProducts, lowStock] = await Promise.all([
      prisma.order.aggregate({ where: { status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true }, _count: true }),
      prisma.order.aggregate({ where: { createdAt: { gte: new Date(new Date().setHours(0, 0, 0, 0)) }, status: { notIn: ["CANCELLED", "REJECTED"] } }, _sum: { totalAmount: true }, _count: true }),
      prisma.order.groupBy({ by: ["status"], _count: true }),
      prisma.orderItem.groupBy({ by: ["productId"], _sum: { quantity: true, total: true }, orderBy: { _sum: { total: "desc" } }, take: 5 }),
      prisma.product.count({ where: { stock: { lte: 5 }, isActive: true } }),
    ]);

    const reportContext = {
      totalOrders: totalRevenue._count,
      totalRevenue: totalRevenue._sum.totalAmount,
      todaySales: todayStats._sum.totalAmount,
      todayOrders: todayStats._count,
      topProductsCount: topProducts.length,
      lowStockProducts: lowStock,
    };

    const { generateSalesInsights } = await import("@/lib/ai");
    const insights = await generateSalesInsights(reportContext);

    return successResponse({
      metrics: reportContext,
      insights,
    });
  } catch (error) {
    console.error("AI insights error:", error);
    return errorResponse("Failed to generate insights");
  }
}
