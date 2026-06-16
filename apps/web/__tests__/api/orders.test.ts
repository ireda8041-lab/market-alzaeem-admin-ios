// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  order: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
    update: vi.fn(),
  },
  orderItem: { createMany: vi.fn() },
  orderStatusHistory: { create: vi.fn() },
  product: { findMany: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
  cart: { findUnique: vi.fn() },
  cartItem: { deleteMany: vi.fn() },
  address: { findUnique: vi.fn() },
  user: { findUnique: vi.fn(), update: vi.fn() },
  coupon: { findUnique: vi.fn(), update: vi.fn() },
  b2BProfile: { findUnique: vi.fn() },
  setting: { findUnique: vi.fn() },
  deliveryZone: { findUnique: vi.fn() },
  inventoryItem: { findUnique: vi.fn(), update: vi.fn() },
  $transaction: vi.fn((fn: any) => fn()),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

vi.mock("@/lib/auth", () => ({
  getAuthUser: vi.fn(),
  generateOrderNumber: vi.fn().mockReturnValue("ORD-TEST-001"),
  generateAccessToken: vi.fn().mockReturnValue("mock-token"),
  generateRefreshToken: vi.fn().mockReturnValue("mock-refresh"),
  setRefreshTokenCookie: vi.fn(),
  setAccessTokenCookie: vi.fn(),
  clearRefreshTokenCookie: vi.fn(),
  clearAccessTokenCookie: vi.fn(),
  getRefreshTokenFromCookie: vi.fn(),
  hashPassword: vi.fn(),
  comparePassword: vi.fn(),
}));

vi.mock("@/lib/account-lock", () => ({
  checkAccountLocked: vi.fn().mockResolvedValue({ locked: false }),
  recordFailedAttempt: vi.fn(),
  resetFailedAttempts: vi.fn(),
}));

vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/notifications", () => ({
  sendNewOrderNotification: vi.fn().mockResolvedValue(undefined),
  sendOrderStatusNotification: vi.fn().mockResolvedValue(undefined),
}));

import { POST as createOrder } from "@/app/api/orders/route";
import { GET as getMyOrders } from "@/app/api/orders/my/route";

function createRequest(method: string, url: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe("Orders API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/orders", () => {
    const orderPayload = {
      addressId: 1,
      paymentMethod: "CASH_ON_DELIVERY",
    };

    it("returns 401 when not authenticated", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue(null);

      const req = createRequest("POST", "http://localhost:3000/api/orders", orderPayload);
      const res = await createOrder(req);
      const data = await res.json();

      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
    });

    it("creates order successfully", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue({ id: 1, name: "Test", phone: "0100", email: null, role: "CUSTOMER", customerType: "B2C", isActive: true, isApprovedB2B: false, branchId: null });

      mockPrisma.cart.findUnique.mockResolvedValue({
        id: 1,
        userId: 1,
        items: [
          { id: 1, quantity: 2, product: { id: 1, name: "Test Product", price: 100, wholesalePrice: null, stock: 50, isActive: true } },
        ],
      });

      mockPrisma.address.findUnique.mockResolvedValue({ id: 1, userId: 1, fullAddress: "123 Test St" });

      mockPrisma.setting.findUnique.mockResolvedValue(null);

      mockPrisma.product.update.mockResolvedValue({});

      mockPrisma.$transaction.mockImplementation(async (fn: any) => {
        const tx = {
          product: { update: vi.fn().mockResolvedValue({}) },
          inventoryItem: { findUnique: vi.fn(), update: vi.fn() },
          order: {
            create: vi.fn().mockResolvedValue({
              id: 1,
              orderNumber: "ORD-TEST-001",
              totalAmount: 200,
              subtotal: 200,
              status: "PENDING",
              paymentStatus: "UNPAID",
              items: [{ id: 1, productId: 1, quantity: 2, price: 100, total: 200 }],
              statusHistory: [{ status: "PENDING", note: "Order placed" }],
            }),
          },
          coupon: { update: vi.fn() },
          cartItem: { deleteMany: vi.fn() },
        };
        return fn(tx);
      });

      const req = createRequest("POST", "http://localhost:3000/api/orders", orderPayload);
      const res = await createOrder(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.order).toHaveProperty("orderNumber");
      expect(data.data.order.status).toBe("PENDING");
    });

    it("returns error for empty cart", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue({ id: 1, name: "Test", phone: "0100", email: null, role: "CUSTOMER", customerType: "B2C", isActive: true, isApprovedB2B: false, branchId: null });

      mockPrisma.cart.findUnique.mockResolvedValue({ id: 1, userId: 1, items: [] });

      const req = createRequest("POST", "http://localhost:3000/api/orders", orderPayload);
      const res = await createOrder(req);
      const data = await res.json();

      expect(res.status).toBe(400);
      expect(data.errorCode).toBe("EMPTY_CART");
    });

    it("returns validation error for invalid payload", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue({ id: 1, name: "Test", phone: "0100", email: null, role: "CUSTOMER", customerType: "B2C", isActive: true, isApprovedB2B: false, branchId: null });

      const req = createRequest("POST", "http://localhost:3000/api/orders", {});
      const res = await createOrder(req);
      const data = await res.json();

      expect(res.status).toBe(422);
      expect(data.success).toBe(false);
      expect(data.errorCode).toBe("VALIDATION_ERROR");
    });
  });

  describe("GET /api/orders/my", () => {
    it("returns 401 when not authenticated", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue(null);

      const req = createRequest("GET", "http://localhost:3000/api/orders/my");
      const res = await getMyOrders(req);
      const data = await res.json();

      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
    });

    it("returns paginated orders for authenticated user", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue({ id: 1, name: "Test", phone: "0100", email: null, role: "CUSTOMER", customerType: "B2C", isActive: true, isApprovedB2B: false, branchId: null });

      mockPrisma.order.findMany.mockResolvedValue([
        {
          id: 1,
          orderNumber: "ORD-001",
          totalAmount: 200,
          status: "PENDING",
          createdAt: new Date().toISOString(),
          items: [{ id: 1, quantity: 2, price: 100, total: 200, product: { id: 1, name: "P1", imageUrl: "/img.jpg" } }],
          statusHistory: [{ status: "PENDING", createdAt: new Date().toISOString() }],
          branch: null,
        },
      ]);
      mockPrisma.order.count.mockResolvedValue(1);

      const req = createRequest("GET", "http://localhost:3000/api/orders/my?page=1&limit=10");
      const res = await getMyOrders(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.orders).toHaveLength(1);
      expect(data.data.orders[0].orderNumber).toBe("ORD-001");
      expect(data.data.pagination).toEqual({ page: 1, limit: 10, total: 1, totalPages: 1 });
    });

    it("filters by status", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue({ id: 1, name: "Test", phone: "0100", email: null, role: "CUSTOMER", customerType: "B2C", isActive: true, isApprovedB2B: false, branchId: null });

      mockPrisma.order.findMany.mockResolvedValue([]);
      mockPrisma.order.count.mockResolvedValue(0);

      const req = createRequest("GET", "http://localhost:3000/api/orders/my?status=DELIVERED");
      await getMyOrders(req);

      const callArgs = mockPrisma.order.findMany.mock.calls[0][0];
      expect(callArgs.where.userId).toBe(1);
      expect(callArgs.where.status).toBe("DELIVERED");
    });
  });
});
