// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  order: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
    count: vi.fn(),
  },
  orderItem: {
    findMany: vi.fn(),
  },
  orderStatusHistory: {
    create: vi.fn(),
  },
  product: {
    update: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockAuthUser,
}));

vi.mock("@/lib/notifications", () => ({
  sendOrderStatusNotification: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/loyalty", () => ({
  awardOrderPoints: vi.fn().mockResolvedValue(undefined),
}));

import { GET as listOrders } from "@/app/api/admin/orders/route";
import { PATCH as updateOrder } from "@/app/api/admin/orders/[id]/route";
import { PATCH as batchUpdate } from "@/app/api/admin/orders/batch/route";

function createRequest(method: string, url: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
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

describe("Admin Orders API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/orders", () => {
    it("returns paginated orders for authorized user", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.order.findMany.mockResolvedValue([
        {
          id: 1,
          orderNumber: "ORD-20260528-0001",
          totalAmount: 500,
          status: "PENDING",
          paymentMethod: "CASH_ON_DELIVERY",
          paymentStatus: "UNPAID",
          createdAt: new Date().toISOString(),
          user: { id: 1, name: "User", phone: "01000000001", customerType: "B2C" },
          branch: null,
          items: [],
          _count: { items: 2 },
        },
      ]);
      mockPrisma.order.count.mockResolvedValue(1);

      const req = createRequest("GET", "http://localhost:3000/api/admin/orders");
      const res = await listOrders(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.orders).toHaveLength(1);
      expect(data.data.pagination.total).toBe(1);
    });

    it("returns unauthorized for non-admin user", async () => {
      mockAuthUser.mockResolvedValue(null);

      const req = createRequest("GET", "http://localhost:3000/api/admin/orders");
      const res = await listOrders(req);
      const data = await res.json();

      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
    });

    it("filters orders by status", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.order.findMany.mockResolvedValue([]);
      mockPrisma.order.count.mockResolvedValue(0);

      const req = createRequest("GET", "http://localhost:3000/api/admin/orders?status=PENDING");
      await listOrders(req);

      const callArgs = mockPrisma.order.findMany.mock.calls[0][0];
      expect(callArgs.where.status).toBe("PENDING");
    });

    it("filters orders by date range", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.order.findMany.mockResolvedValue([]);
      mockPrisma.order.count.mockResolvedValue(0);

      const req = createRequest(
        "GET",
        "http://localhost:3000/api/admin/orders?dateFrom=2026-05-01&dateTo=2026-05-28"
      );
      await listOrders(req);

      const callArgs = mockPrisma.order.findMany.mock.calls[0][0];
      expect(callArgs.where.createdAt.gte).toBe("2026-05-01");
      expect(callArgs.where.createdAt.lte).toContain("2026-05-28");
    });

    it("scopes to user branch for non-admin roles", async () => {
      mockAuthUser.mockResolvedValue({ ...adminUser, role: "BRANCH_MANAGER", branchId: 3 });
      mockPrisma.order.findMany.mockResolvedValue([]);
      mockPrisma.order.count.mockResolvedValue(0);

      const req = createRequest("GET", "http://localhost:3000/api/admin/orders");
      await listOrders(req);

      const callArgs = mockPrisma.order.findMany.mock.calls[0][0];
      expect(callArgs.where.branchId).toBe(3);
    });
  });

  describe("PATCH /api/admin/orders/[id]", () => {
    it("updates order status successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.order.findUnique.mockResolvedValue({ id: 1, status: "PENDING" });
      mockPrisma.orderItem.findMany.mockResolvedValue([]);
      mockPrisma.order.update.mockResolvedValue({ id: 1, status: "ACCEPTED" });

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/orders/1", {
        status: "ACCEPTED",
      });
      const res = await updateOrder(req, { params: Promise.resolve({ id: "1" }) });
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
    });

    it("returns validation error for invalid status", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.order.findUnique.mockResolvedValue({ id: 1, status: "PENDING" });

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/orders/1", {
        status: "INVALID_STATUS",
      });
      const res = await updateOrder(req, { params: Promise.resolve({ id: "1" }) });
      const data = await res.json();

      expect(res.status).toBe(422);
      expect(data.success).toBe(false);
    });

    it("returns unauthorized for non-admin user", async () => {
      mockAuthUser.mockResolvedValue(null);

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/orders/1", {
        status: "ACCEPTED",
      });
      const res = await updateOrder(req, { params: Promise.resolve({ id: "1" }) });
      const data = await res.json();

      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
    });

    it("restocks items when cancelling order", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.order.findUnique.mockResolvedValue({ id: 1, status: "PENDING" });
      mockPrisma.orderItem.findMany.mockResolvedValue([
        { id: 1, productId: 1, quantity: 5, price: 100, total: 500 },
        { id: 2, productId: 2, quantity: 3, price: 200, total: 600 },
      ]);
      mockPrisma.order.update.mockResolvedValue({ id: 1, status: "CANCELLED" });

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/orders/1", {
        status: "CANCELLED",
      });
      const res = await updateOrder(req, { params: Promise.resolve({ id: "1" }) });
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(mockPrisma.product.update).toHaveBeenCalledTimes(2);
    });

    it("returns 404 for non-existent order", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.order.findUnique.mockResolvedValue(null);

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/orders/999", {
        status: "ACCEPTED",
      });
      const res = await updateOrder(req, { params: Promise.resolve({ id: "999" }) });
      const data = await res.json();

      expect(res.status).toBe(404);
      expect(data.success).toBe(false);
    });
  });

  describe("PATCH /api/admin/orders/batch", () => {
    it("updates multiple orders successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.order.updateMany.mockResolvedValue({ count: 3 });

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/orders/batch", {
        ids: [1, 2, 3],
        status: "ACCEPTED",
      });
      const res = await batchUpdate(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.updated).toBe(3);
    });

    it("returns 403 for user without orders.update_status permission", async () => {
      mockAuthUser.mockResolvedValue({ ...adminUser, role: "CUSTOMER" });

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/orders/batch", {
        ids: [1],
        status: "ACCEPTED",
      });
      const res = await batchUpdate(req);
      const data = await res.json();

      expect(res.status).toBe(403);
      expect(data.success).toBe(false);
    });

    it("returns validation error with empty ids", async () => {
      mockAuthUser.mockResolvedValue(adminUser);

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/orders/batch", {
        ids: [],
        status: "ACCEPTED",
      });
      const res = await batchUpdate(req);
      const data = await res.json();

      expect(res.status).toBe(422);
      expect(data.success).toBe(false);
    });
  });
});
