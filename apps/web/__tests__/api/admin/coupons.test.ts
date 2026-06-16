// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  coupon: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));

vi.mock("@/lib/rbac", () => ({
  hasPermission: vi.fn((role: string) => role.includes("ADMIN")),
}));

vi.mock("@/lib/validations", () => ({
  couponSchema: {
    safeParse: vi.fn((data: unknown) => {
      if (data && typeof data === "object" && "code" in (data as any) && (data as any).code) {
        return { success: true, data };
      }
      return { success: false, error: { issues: [{ message: "Code is required" }] } };
    }),
  },
}));

import { GET, POST, PATCH, DELETE } from "@/app/api/admin/coupons/route";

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

const couponFixture = {
  id: 1,
  code: "SAVE20",
  description: "20% off",
  discountType: "PERCENTAGE",
  discountValue: 20,
  isActive: true,
  _count: { orders: 5 },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("Admin Coupons API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/coupons", () => {
    it("returns paginated coupons list", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.coupon.findMany.mockResolvedValue([couponFixture]);
      mockPrisma.coupon.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/coupons"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.coupons).toHaveLength(1);
      expect(json.data.coupons[0].code).toBe("SAVE20");
    });

    it("returns empty list when no coupons", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.coupon.findMany.mockResolvedValue([]);
      mockPrisma.coupon.count.mockResolvedValue(0);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/coupons"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.coupons).toEqual([]);
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/coupons"));
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/admin/coupons", () => {
    it("creates a coupon successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.coupon.create.mockResolvedValue(couponFixture);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/coupons", {
          code: "SAVE20",
          discountType: "PERCENTAGE",
          discountValue: 20,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
      expect(mockPrisma.coupon.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ code: "SAVE20" }),
        })
      );
    });

    it("returns validation error for missing code", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/coupons", { discountType: "PERCENTAGE" })
      );
      expect(res.status).toBe(422);
    });
  });

  describe("PATCH /api/admin/coupons", () => {
    it("updates a coupon successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.coupon.update.mockResolvedValue({ ...couponFixture, discountValue: 25 });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/coupons", {
          id: 1,
          discountValue: 25,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("returns error when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/coupons", { discountValue: 25 })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("DELETE /api/admin/coupons", () => {
    it("soft deletes coupon", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.coupon.update.mockResolvedValue({ ...couponFixture, isActive: false });

      const res = await DELETE(
        createRequest("DELETE", "http://localhost:3000/api/admin/coupons?id=1")
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockPrisma.coupon.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { isActive: false } })
      );
    });

    it("returns error when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await DELETE(createRequest("DELETE", "http://localhost:3000/api/admin/coupons"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("Database error handling", () => {
    it("returns error on database failure", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.coupon.findMany.mockRejectedValue(new Error("DB error"));

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/coupons"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
