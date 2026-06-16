// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  order: {
    aggregate: vi.fn(),
    count: vi.fn(),
    groupBy: vi.fn(),
  },
  user: {
    count: vi.fn(),
  },
  branch: {
    findMany: vi.fn(),
  },
  product: {
    findMany: vi.fn(),
  },
  $queryRawUnsafe: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockAuthUser,
}));

import { GET as getDashboard } from "@/app/api/admin/dashboard/route";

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

describe("Admin Dashboard API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const defaultAggregate = () => ({
    _sum: { totalAmount: 50000, discountAmount: 1000, deliveryFee: 500 },
    _count: 150,
  });

  it("returns dashboard data for authorized admin", async () => {
    mockAuthUser.mockResolvedValue(adminUser);

    mockPrisma.order.aggregate.mockResolvedValue(defaultAggregate());
    mockPrisma.order.count
      .mockResolvedValueOnce(5)
      .mockResolvedValueOnce(3)
      .mockResolvedValueOnce(20);
    mockPrisma.order.groupBy
      .mockResolvedValueOnce([
        { status: "PENDING", _count: 10 },
        { status: "DELIVERED", _count: 80 },
      ])
      .mockResolvedValueOnce([
        { paymentMethod: "CASH_ON_DELIVERY", _sum: { totalAmount: 30000 } },
        { paymentMethod: "WALLET", _sum: { totalAmount: 20000 } },
      ])
      .mockResolvedValueOnce([
        { branchId: 1, _sum: { totalAmount: 25000 }, _count: 75 },
      ]);
    mockPrisma.$queryRawUnsafe
      .mockResolvedValueOnce([
        { productId: 1, quantity: 50, total: 5000 },
      ])
      .mockResolvedValueOnce([
        { date: "2026-05-01", orders: 5, revenue: 2000 },
        { date: "2026-05-02", orders: 3, revenue: 1500 },
      ])
      .mockResolvedValueOnce([
        { id: 1, name: "Low Stock Item", stock: 2 },
      ]);
    mockPrisma.user.count.mockResolvedValue(10);
    mockPrisma.branch.findMany.mockResolvedValue([{ id: 1, name: "Main Branch" }]);
    mockPrisma.product.findMany.mockResolvedValue([
      { id: 1, name: "Top Product", price: 100, costPrice: 70 },
    ]);

    const req = createRequest("http://localhost:3000/api/admin/dashboard");
    const res = await getDashboard(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.summary).toBeDefined();
    expect(data.data.summary.totalRevenue).toBe(50000);
    expect(data.data.summary.totalOrders).toBe(150);
    expect(data.data.summary.pending).toBe(5);
    expect(data.data.ordersByStatus).toHaveLength(2);
    expect(data.data.ordersByPayment).toHaveLength(2);
    expect(data.data.branches).toHaveLength(1);
    expect(data.data.topProducts).toHaveLength(1);
    expect(data.data.dailySales).toHaveLength(2);
    expect(data.data.lowStockProducts).toHaveLength(1);
  });

  it("returns 401 for unauthenticated request", async () => {
    mockAuthUser.mockResolvedValue(null);

    const req = createRequest("http://localhost:3000/api/admin/dashboard");
    const res = await getDashboard(req);
    const data = await res.json();

    expect(res.status).toBe(401);
    expect(data.success).toBe(false);
  });

  it("returns 401 for user without finance.view permission", async () => {
    mockAuthUser.mockResolvedValue({ ...adminUser, role: "CUSTOMER" });

    const req = createRequest("http://localhost:3000/api/admin/dashboard");
    const res = await getDashboard(req);
    const data = await res.json();

    expect(res.status).toBe(401);
    expect(data.success).toBe(false);
  });

  it("handles empty dashboard gracefully", async () => {
    mockAuthUser.mockResolvedValue(adminUser);
    mockPrisma.order.aggregate.mockResolvedValue({
      _sum: { totalAmount: 0, discountAmount: 0, deliveryFee: 0 },
      _count: 0,
    });
    mockPrisma.order.count.mockResolvedValue(0);
    mockPrisma.order.groupBy.mockResolvedValue([]);
    mockPrisma.$queryRawUnsafe.mockResolvedValue([]);
    mockPrisma.user.count.mockResolvedValue(0);
    mockPrisma.branch.findMany.mockResolvedValue([]);
    mockPrisma.product.findMany.mockResolvedValue([]);

    const req = createRequest("http://localhost:3000/api/admin/dashboard");
    const res = await getDashboard(req);
    const data = await res.json();

    expect(res.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.data.summary.todaySales).toBe(0);
    expect(data.data.topProducts).toEqual([]);
    expect(data.data.lowStockProducts).toEqual([]);
  });
});
