// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  order: {
    aggregate: vi.fn(),
    count: vi.fn(),
    groupBy: vi.fn(),
  },
  orderItem: {
    groupBy: vi.fn(),
  },
  product: {
    findMany: vi.fn(),
  },
  user: {
    count: vi.fn(),
  },
  branch: {
    findMany: vi.fn(),
  },
  wallet: {
    aggregate: vi.fn(),
  },
  walletTransaction: {
    aggregate: vi.fn(),
  },
  $queryRawUnsafe: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockAuthUser,
}));

import { GET as getReports } from "@/app/api/admin/reports/route";

function createRequest(url: string) {
  return new NextRequest(url);
}

const adminUser = {
  id: 1,
  name: "Admin",
  phone: "01000000000",
  email: null,
  role: "ADMIN",
  customerType: "B2C",
  isActive: true,
  isApprovedB2B: false,
  branchId: null,
};

const fullAggregate = () => ({
  _sum: { totalAmount: 50000, discountAmount: 1000, deliveryFee: 500, subtotal: 48000, taxAmount: 2000 },
  _count: 150,
});

describe("Admin Reports API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 401 for unauthenticated request", async () => {
    mockAuthUser.mockResolvedValue(null);

    const req = createRequest("http://localhost:3000/api/admin/reports");
    const res = await getReports(req);
    const data = await res.json();

    expect(res.status).toBe(401);
    expect(data.success).toBe(false);
  });

  it("returns comprehensive report with all sections", async () => {
    mockAuthUser.mockResolvedValue(adminUser);

    mockPrisma.order.aggregate
      .mockResolvedValueOnce(fullAggregate())
      .mockResolvedValueOnce({ _sum: { totalAmount: 1200 }, _count: 8 })
      .mockResolvedValueOnce({ _sum: { totalAmount: 900 }, _count: 5 })
      .mockResolvedValueOnce({ _sum: { totalAmount: 30000 }, _count: 90 })
      .mockResolvedValueOnce({ _sum: { totalAmount: 500 }, _count: 2 })
      .mockResolvedValueOnce({ _sum: { taxAmount: 2000 } });

    mockPrisma.order.groupBy
      .mockResolvedValueOnce([
        { status: "PENDING", _count: 10, _sum: { totalAmount: 3000 } },
        { status: "DELIVERED", _count: 120, _sum: { totalAmount: 40000 } },
        { status: "OUT_FOR_DELIVERY", _count: 5, _sum: { totalAmount: 2000 } },
      ])
      .mockResolvedValueOnce([
        { paymentMethod: "CASH_ON_DELIVERY", _count: 80, _sum: { totalAmount: 30000 } },
        { paymentMethod: "WALLET", _count: 70, _sum: { totalAmount: 20000 } },
      ])
      .mockResolvedValueOnce([
        { branchId: 1, _sum: { totalAmount: 30000, deliveryFee: 300 }, _count: 90 },
        { branchId: 2, _sum: { totalAmount: 20000, deliveryFee: 200 }, _count: 60 },
      ])
      .mockResolvedValueOnce([
        { paymentStatus: "PAID", _count: 100, _sum: { totalAmount: 40000 } },
        { paymentStatus: "UNPAID", _count: 50, _sum: { totalAmount: 10000 } },
      ]);

    mockPrisma.orderItem.groupBy.mockResolvedValueOnce([
      { productId: 1, _sum: { quantity: 50, total: 5000 } },
      { productId: 2, _sum: { quantity: 30, total: 3000 } },
    ]);

    mockPrisma.$queryRawUnsafe
      .mockResolvedValueOnce([{ type: "B2C", count: 100, revenue: 35000 }, { type: "B2B", count: 50, revenue: 15000 }])
      .mockResolvedValueOnce([{ code: "SAVE10", discountType: "PERCENTAGE", discountValue: 10, used: 20, discounted: 500 }])
      .mockResolvedValueOnce([{ date: "2026-05-01", orders: 5, revenue: 2000 }, { date: "2026-05-02", orders: 3, revenue: 1500 }])
      .mockResolvedValueOnce([{ id: 1, name: "Top Customer", phone: "01000000001", customerType: "B2C", orderCount: 15, totalSpent: 15000 }])
      .mockResolvedValueOnce([{ id: 2, name: "B2B Corp", companyName: "Acme Inc", orderCount: 30, totalSpent: 80000, creditLimit: 100000, currentCreditUsed: 30000 }])
      .mockResolvedValueOnce([{ id: 1, name: "Produce", sold: 200, revenue: 10000 }, { id: 2, name: "Dairy", sold: 150, revenue: 8000 }])
      .mockResolvedValueOnce([{ name: "Driver A", deliveries: 50, completed: 45, active: 3 }]);

    mockPrisma.order.count.mockResolvedValueOnce(5);

    mockPrisma.branch.findMany.mockResolvedValueOnce([
      { id: 1, name: "Main Branch" },
      { id: 2, name: "Secondary Branch" },
    ]);
    mockPrisma.product.findMany.mockResolvedValueOnce([
      { id: 1, name: "Apple", price: 100, costPrice: 70 },
      { id: 2, name: "Milk", price: 50, costPrice: 35 },
    ]);
    mockPrisma.user.count
      .mockResolvedValueOnce(150)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(20);

    const req = createRequest("http://localhost:3000/api/admin/reports");
    const res = await getReports(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.summary.totalRevenue).toBe(50000);
    expect(data.data.summary.totalOrders).toBe(150);
    expect(data.data.summary.todaySales).toBe(1200);
    expect(data.data.summary.yesterdaySales).toBe(900);
    expect(data.data.summary.lastMonthRevenue).toBe(30000);
    expect(data.data.summary.cancelled).toBe(5);
    expect(data.data.ordersByStatus).toHaveLength(3);
    expect(data.data.ordersByPayment).toHaveLength(2);
    expect(data.data.branches).toHaveLength(2);
    expect(data.data.b2cVsB2b).toHaveLength(2);
    expect(data.data.topProducts).toHaveLength(2);
    expect(data.data.couponUsage).toHaveLength(1);
    expect(data.data.dailySales).toHaveLength(2);
    expect(data.data.topCustomers).toHaveLength(1);
    expect(data.data.topB2b).toHaveLength(1);
    expect(data.data.categorySales).toHaveLength(2);
    expect(data.data.deliveryAgents).toHaveLength(1);
    expect(data.data.paidVsUnpaid).toHaveLength(2);
    expect(data.data.totalWallets).toBeUndefined();
  });

  it("handles empty data gracefully", async () => {
    mockAuthUser.mockResolvedValue(adminUser);

    const emptyAgg = { _sum: { totalAmount: 0, discountAmount: 0, deliveryFee: 0, subtotal: 0, taxAmount: 0 }, _count: 0 };
    mockPrisma.order.aggregate.mockResolvedValue(emptyAgg);
    mockPrisma.order.groupBy.mockResolvedValue([]);
    mockPrisma.orderItem.groupBy.mockResolvedValue([]);
    mockPrisma.$queryRawUnsafe.mockResolvedValue([]);
    mockPrisma.order.count.mockResolvedValue(0);
    mockPrisma.branch.findMany.mockResolvedValue([]);
    mockPrisma.product.findMany.mockResolvedValue([]);
    mockPrisma.user.count.mockResolvedValue(0);

    const req = createRequest("http://localhost:3000/api/admin/reports");
    const res = await getReports(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.data.summary.totalRevenue).toBe(0);
    expect(data.data.summary.totalOrders).toBe(0);
    expect(data.data.summary.todaySales).toBe(0);
    expect(data.data.topProducts).toEqual([]);
  });

  it("supports dateFrom, dateTo, and branchId filters", async () => {
    mockAuthUser.mockResolvedValue(adminUser);

    const emptyAgg = { _sum: { totalAmount: 0, discountAmount: 0, deliveryFee: 0, subtotal: 0, taxAmount: 0 }, _count: 0 };
    mockPrisma.order.aggregate.mockResolvedValue(emptyAgg);
    mockPrisma.order.groupBy.mockResolvedValue([]);
    mockPrisma.orderItem.groupBy.mockResolvedValue([]);
    mockPrisma.$queryRawUnsafe.mockResolvedValue([]);
    mockPrisma.order.count.mockResolvedValue(0);
    mockPrisma.branch.findMany.mockResolvedValue([]);
    mockPrisma.product.findMany.mockResolvedValue([]);
    mockPrisma.user.count.mockResolvedValue(0);

    const req = createRequest("http://localhost:3000/api/admin/reports?dateFrom=2026-05-01&dateTo=2026-05-28&branchId=2");
    await getReports(req);

    const callArgs = mockPrisma.order.aggregate.mock.calls[0][0];
    expect(callArgs.where.createdAt.gte).toBe("2026-05-01");
    expect(callArgs.where.createdAt.lte).toContain("2026-05-28T23:59:59");
    expect(callArgs.where.branchId).toBe(2);
  });

  it("supports includeLoyalty parameter", async () => {
    mockAuthUser.mockResolvedValue(adminUser);

    mockPrisma.order.aggregate
      .mockResolvedValueOnce(fullAggregate())
      .mockResolvedValueOnce({ _sum: { totalAmount: 1200 }, _count: 8 })
      .mockResolvedValueOnce({ _sum: { totalAmount: 900 }, _count: 5 })
      .mockResolvedValueOnce({ _sum: { totalAmount: 30000 }, _count: 90 })
      .mockResolvedValueOnce({ _sum: { totalAmount: 500 }, _count: 2 })
      .mockResolvedValueOnce({ _sum: { taxAmount: 2000 } });

    mockPrisma.order.groupBy
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    mockPrisma.orderItem.groupBy.mockResolvedValueOnce([]);

    mockPrisma.$queryRawUnsafe
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([]);

    mockPrisma.wallet.aggregate.mockResolvedValueOnce({
      _sum: { lifetimePoints: 50000, balance: 15000 },
      _count: 200,
    });
    mockPrisma.walletTransaction.aggregate.mockResolvedValueOnce({
      _count: 25,
    });

    mockPrisma.order.count.mockResolvedValueOnce(5);

    mockPrisma.branch.findMany.mockResolvedValueOnce([]);
    mockPrisma.product.findMany.mockResolvedValueOnce([]);
    mockPrisma.user.count
      .mockResolvedValueOnce(150)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(20);

    const req = createRequest("http://localhost:3000/api/admin/reports?includeLoyalty=true");
    const res = await getReports(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.data.totalWallets).toBe(200);
    expect(data.data.totalPoints).toBe(50000);
    expect(data.data.totalCashback).toBe(15000);
    expect(data.data.totalReferrals).toBe(25);
  });
});
