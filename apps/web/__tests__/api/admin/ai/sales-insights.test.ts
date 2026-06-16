// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  order: {
    aggregate: vi.fn(),
    groupBy: vi.fn(),
  },
  orderItem: {
    groupBy: vi.fn(),
  },
  product: {
    count: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

const mockHasPermission = vi.hoisted(() => vi.fn());
vi.mock("@/lib/rbac", () => ({ hasPermission: mockHasPermission }));

const mockGenerateSalesInsights = vi.hoisted(() => vi.fn());
vi.mock("@/lib/ai", () => ({ generateSalesInsights: mockGenerateSalesInsights }));

import { GET as getSalesInsights } from "@/app/api/admin/ai/sales-insights/route";

function createRequest(method: string, url: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const adminUser = {
  id: 1, name: "Admin", phone: "01000000000", role: "ADMIN",
  email: "admin@test.com", customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

const totalRevenueAgg = { _sum: { totalAmount: 150000 }, _count: 300 };
const todayStatsAgg = { _sum: { totalAmount: 5000 }, _count: 15 };
const statusBreakdown = [
  { status: "PENDING", _count: 20 },
  { status: "ACCEPTED", _count: 150 },
  { status: "DELIVERED", _count: 100 },
  { status: "CANCELLED", _count: 30 },
];
const topProducts = [
  { productId: 1, _sum: { quantity: 50, total: 25000 } },
  { productId: 2, _sum: { quantity: 30, total: 15000 } },
];
const lowStockCount = 8;

const dummyInsight = "المبيعات اليومية قوية بنسبة زيادة 15% مقارنة بالأسبوع الماضي";

describe("Admin AI Sales Insights API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/ai/sales-insights", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await getSalesInsights(createRequest("GET", "http://localhost:3000/api/admin/ai/sales-insights"));
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await getSalesInsights(createRequest("GET", "http://localhost:3000/api/admin/ai/sales-insights"));
      expect(res.status).toBe(401);
    });

    it("returns metrics and AI-generated insights", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.order.aggregate
        .mockResolvedValueOnce(totalRevenueAgg)
        .mockResolvedValueOnce(todayStatsAgg);
      mockPrisma.order.groupBy.mockResolvedValue(statusBreakdown);
      mockPrisma.orderItem.groupBy.mockResolvedValue(topProducts);
      mockPrisma.product.count.mockResolvedValue(lowStockCount);
      mockGenerateSalesInsights.mockResolvedValue(dummyInsight);

      const res = await getSalesInsights(createRequest("GET", "http://localhost:3000/api/admin/ai/sales-insights"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.metrics.totalOrders).toBe(300);
      expect(json.data.metrics.totalRevenue).toBe(150000);
      expect(json.data.metrics.todaySales).toBe(5000);
      expect(json.data.metrics.todayOrders).toBe(15);
      expect(json.data.metrics.topProductsCount).toBe(2);
      expect(json.data.metrics.lowStockProducts).toBe(8);
      expect(json.data.insights).toBe(dummyInsight);
    });

    it("calls generateSalesInsights with the correct context", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.order.aggregate
        .mockResolvedValueOnce(totalRevenueAgg)
        .mockResolvedValueOnce(todayStatsAgg);
      mockPrisma.order.groupBy.mockResolvedValue(statusBreakdown);
      mockPrisma.orderItem.groupBy.mockResolvedValue(topProducts);
      mockPrisma.product.count.mockResolvedValue(lowStockCount);
      mockGenerateSalesInsights.mockResolvedValue(dummyInsight);

      await getSalesInsights(createRequest("GET", "http://localhost:3000/api/admin/ai/sales-insights"));

      expect(mockGenerateSalesInsights).toHaveBeenCalledWith({
        totalOrders: 300,
        totalRevenue: 150000,
        todaySales: 5000,
        todayOrders: 15,
        topProductsCount: 2,
        lowStockProducts: 8,
      });
    });

    it("excludes cancelled and rejected orders from revenue aggregates", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.order.aggregate
        .mockResolvedValueOnce(totalRevenueAgg)
        .mockResolvedValueOnce(todayStatsAgg);
      mockPrisma.order.groupBy.mockResolvedValue(statusBreakdown);
      mockPrisma.orderItem.groupBy.mockResolvedValue(topProducts);
      mockPrisma.product.count.mockResolvedValue(lowStockCount);
      mockGenerateSalesInsights.mockResolvedValue(dummyInsight);

      await getSalesInsights(createRequest("GET", "http://localhost:3000/api/admin/ai/sales-insights"));

      const aggCallArgs = mockPrisma.order.aggregate.mock.calls[0][0];
      expect(aggCallArgs.where.status.notIn).toContain("CANCELLED");
      expect(aggCallArgs.where.status.notIn).toContain("REJECTED");
    });

    it("handles empty data gracefully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.order.aggregate
        .mockResolvedValueOnce({ _sum: { totalAmount: null }, _count: 0 })
        .mockResolvedValueOnce({ _sum: { totalAmount: null }, _count: 0 });
      mockPrisma.order.groupBy.mockResolvedValue([]);
      mockPrisma.orderItem.groupBy.mockResolvedValue([]);
      mockPrisma.product.count.mockResolvedValue(0);
      mockGenerateSalesInsights.mockResolvedValue("لا توجد بيانات كافية");

      const res = await getSalesInsights(createRequest("GET", "http://localhost:3000/api/admin/ai/sales-insights"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.metrics.totalOrders).toBe(0);
      expect(json.data.metrics.totalRevenue).toBeNull();
      expect(json.data.metrics.todaySales).toBeNull();
      expect(json.data.metrics.todayOrders).toBe(0);
      expect(json.data.metrics.topProductsCount).toBe(0);
      expect(json.data.metrics.lowStockProducts).toBe(0);
      expect(json.data.insights).toBe("لا توجد بيانات كافية");
    });

    it("aggregates are called with correct Prisma arguments", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.order.aggregate
        .mockResolvedValueOnce(totalRevenueAgg)
        .mockResolvedValueOnce(todayStatsAgg);
      mockPrisma.order.groupBy.mockResolvedValue(statusBreakdown);
      mockPrisma.orderItem.groupBy.mockResolvedValue(topProducts);
      mockPrisma.product.count.mockResolvedValue(lowStockCount);
      mockGenerateSalesInsights.mockResolvedValue(dummyInsight);

      await getSalesInsights(createRequest("GET", "http://localhost:3000/api/admin/ai/sales-insights"));

      expect(mockPrisma.orderItem.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ by: ["productId"], take: 5 })
      );
      expect(mockPrisma.product.count).toHaveBeenCalledWith(
        expect.objectContaining({ where: { stock: { lte: 5 }, isActive: true } })
      );
    });
  });
});
