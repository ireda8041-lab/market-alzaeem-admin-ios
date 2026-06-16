// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  user: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  b2BProfile: {
    update: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));

const mockHasPermission = vi.hoisted(() => vi.fn());
vi.mock("@/lib/rbac", () => ({ hasPermission: mockHasPermission }));

import { GET as listB2B, PATCH as updateB2B, DELETE as removeB2B } from "@/app/api/admin/b2b/route";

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

const b2bUserFixture = {
  id: 2,
  name: "B2B Customer",
  phone: "01000000001",
  role: "CUSTOMER",
  customerType: "B2B",
  isApprovedB2B: false,
  isActive: true,
  branchId: null,
  b2bProfile: {
    id: 1,
    userId: 2,
    companyName: "شركة التجارة",
    taxId: "123456789",
    creditLimit: 50000,
    paymentTerms: 30,
    createdAt: new Date().toISOString(),
  },
  _count: { orders: 5 },
};

describe("Admin B2B API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/b2b", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await listB2B(createRequest("GET", "http://localhost:3000/api/admin/b2b"));
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await listB2B(createRequest("GET", "http://localhost:3000/api/admin/b2b"));
      expect(res.status).toBe(401);
    });

    it("returns all B2B users with profiles and order counts", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findMany.mockResolvedValue([b2bUserFixture]);

      const res = await listB2B(createRequest("GET", "http://localhost:3000/api/admin/b2b"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.b2bUsers).toHaveLength(1);
      expect(json.data.b2bUsers[0].b2bProfile.companyName).toBe("شركة التجارة");
      expect(json.data.b2bUsers[0]._count.orders).toBe(5);
    });

    it("filters by pending status", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findMany.mockResolvedValue([]);

      await listB2B(createRequest("GET", "http://localhost:3000/api/admin/b2b?status=pending"));

      const callArgs = mockPrisma.user.findMany.mock.calls[0][0];
      expect(callArgs.where.customerType).toBe("B2B");
      expect(callArgs.where.isApprovedB2B).toBe(false);
      expect(callArgs.where.b2bProfile).toEqual({ isNot: null });
    });

    it("filters by approved status", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findMany.mockResolvedValue([{ ...b2bUserFixture, isApprovedB2B: true }]);

      await listB2B(createRequest("GET", "http://localhost:3000/api/admin/b2b?status=approved"));

      const callArgs = mockPrisma.user.findMany.mock.calls[0][0];
      expect(callArgs.where.isApprovedB2B).toBe(true);
    });

    it("handles empty B2B list gracefully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findMany.mockResolvedValue([]);

      const res = await listB2B(createRequest("GET", "http://localhost:3000/api/admin/b2b"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.b2bUsers).toEqual([]);
    });
  });

  describe("PATCH /api/admin/b2b", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await updateB2B(
        createRequest("PATCH", "http://localhost:3000/api/admin/b2b", { userId: 2, action: "approve" })
      );
      expect(res.status).toBe(401);
    });

    it("returns error when userId is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await updateB2B(
        createRequest("PATCH", "http://localhost:3000/api/admin/b2b", { action: "approve" })
      );
      const json = await res.json();
      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("approves a B2B user", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.update.mockResolvedValue({ ...b2bUserFixture, isApprovedB2B: true });

      const res = await updateB2B(
        createRequest("PATCH", "http://localhost:3000/api/admin/b2b", { userId: 2, action: "approve" })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("B2B account approved");
      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 2 }, data: { isApprovedB2B: true } })
      );
    });

    it("returns 401 when approving without permission", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await updateB2B(
        createRequest("PATCH", "http://localhost:3000/api/admin/b2b", { userId: 2, action: "approve" })
      );
      expect(res.status).toBe(401);
    });

    it("rejects a B2B user deleting profile and reverting to B2C", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.b2BProfile.deleteMany.mockResolvedValue({ count: 1 });
      mockPrisma.user.update.mockResolvedValue({ ...b2bUserFixture, customerType: "B2C", isApprovedB2B: false });

      const res = await updateB2B(
        createRequest("PATCH", "http://localhost:3000/api/admin/b2b", { userId: 2, action: "reject" })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.message).toBe("B2B application rejected");
      expect(mockPrisma.b2BProfile.deleteMany).toHaveBeenCalledWith({ where: { userId: 2 } });
      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 2 }, data: { isApprovedB2B: false, customerType: "B2C" } })
      );
    });

    it("updates B2B settings", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.b2BProfile.update.mockResolvedValue({ ...b2bUserFixture.b2bProfile, creditLimit: 75000 });

      const res = await updateB2B(
        createRequest("PATCH", "http://localhost:3000/api/admin/b2b", { userId: 2, creditLimit: 75000, paymentTerms: 45 })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("B2B settings updated");
      expect(mockPrisma.b2BProfile.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 2 } })
      );
    });

    it("returns error for invalid action", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await updateB2B(
        createRequest("PATCH", "http://localhost:3000/api/admin/b2b", { userId: 2, action: "unknown" })
      );
      const json = await res.json();
      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/admin/b2b", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await removeB2B(
        createRequest("DELETE", "http://localhost:3000/api/admin/b2b", { userId: 2 })
      );
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await removeB2B(
        createRequest("DELETE", "http://localhost:3000/api/admin/b2b", { userId: 2 })
      );
      expect(res.status).toBe(401);
    });

    it("returns error when userId is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      const res = await removeB2B(
        createRequest("DELETE", "http://localhost:3000/api/admin/b2b", {})
      );
      const json = await res.json();
      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("removes B2B profile and reverts user to B2C", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.b2BProfile.deleteMany.mockResolvedValue({ count: 1 });
      mockPrisma.user.update.mockResolvedValue({ ...b2bUserFixture, customerType: "B2C", isApprovedB2B: false });

      const res = await removeB2B(
        createRequest("DELETE", "http://localhost:3000/api/admin/b2b", { userId: 2 })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("B2B profile removed");
      expect(mockPrisma.b2BProfile.deleteMany).toHaveBeenCalledWith({ where: { userId: 2 } });
      expect(mockPrisma.user.update).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 2 }, data: { isApprovedB2B: false, customerType: "B2C" } })
      );
    });
  });
});
