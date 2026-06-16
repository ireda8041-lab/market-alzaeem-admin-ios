// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  inventoryItem: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    count: vi.fn(),
  },
  branch: {
    findMany: vi.fn(),
  },
  $transaction: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));

vi.mock("@/lib/rbac", () => ({
  hasPermission: vi.fn((role: string) => role.includes("ADMIN") || role === "INVENTORY_MANAGER"),
}));

import { GET, POST, PATCH } from "@/app/api/admin/inventory/route";

function createRequest(method: string, url: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const adminUser = {
  id: 1, name: "Admin", phone: "01000000000", role: "ADMIN",
  email: null, customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

const inventoryItemFixture = {
  id: 1,
  productId: 1,
  branchId: 1,
  quantity: 50,
  reservedQty: 5,
  product: { id: 1, name: "منتج", slug: "product-1", sku: "SKU-001", price: 100, imageUrl: null, minStockAlert: 5, isActive: true },
  branch: { id: 1, name: "الفرع الرئيسي" },
};

const branchWithInventoryFixture = {
  id: 1,
  name: "الفرع الرئيسي",
  inventory: [inventoryItemFixture],
};

describe("Admin Inventory API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/inventory", () => {
    it("returns inventory by branch when branchId provided", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([inventoryItemFixture]);
      mockPrisma.inventoryItem.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/inventory?branchId=1"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.inventory).toHaveLength(1);
      expect(json.data.inventory[0].quantity).toBe(50);
    });

    it("returns all branches with inventory when no branchId", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.branch.findMany.mockResolvedValue([branchWithInventoryFixture]);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/inventory"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.branches).toHaveLength(1);
      expect(json.data.branches[0].name).toBe("الفرع الرئيسي");
    });

    it("filters by low stock when lowStock=true", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.inventoryItem.findMany.mockResolvedValue([]);
      mockPrisma.inventoryItem.count.mockResolvedValue(0);

      await GET(createRequest("GET", "http://localhost:3000/api/admin/inventory?branchId=1&lowStock=true"));

      const callArgs = mockPrisma.inventoryItem.findMany.mock.calls[0][0];
      expect(callArgs.where.quantity.lte).toBe(5);
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/inventory"));
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/admin/inventory", () => {
    it("adjusts inventory successfully with upsert", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.inventoryItem.upsert.mockResolvedValue(inventoryItemFixture);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/inventory", {
          branchId: 1,
          productId: 1,
          quantity: 100,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("returns error when branchId or productId missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/inventory", { quantity: 100 })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("PATCH /api/admin/inventory (transfer)", () => {
    it("transfers stock between branches successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.$transaction.mockImplementation(async (cb: Function) => {
        const tx = {
          inventoryItem: {
            findUnique: vi.fn().mockResolvedValue({ id: 1, quantity: 50 }),
            update: vi.fn().mockResolvedValue({}),
            upsert: vi.fn().mockResolvedValue({}),
          },
        };
        return cb(tx);
      });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/inventory", {
          productId: 1,
          fromBranchId: 1,
          toBranchId: 2,
          quantity: 10,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("returns error when required fields missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/inventory", { productId: 1 })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("handles insufficient stock error", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.$transaction.mockRejectedValue(new Error("Insufficient stock in source branch"));

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/inventory", {
          productId: 1,
          fromBranchId: 1,
          toBranchId: 2,
          quantity: 999,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("Database error handling", () => {
    it("returns error on database failure", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.inventoryItem.findMany.mockRejectedValue(new Error("DB error"));

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/inventory?branchId=1"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
