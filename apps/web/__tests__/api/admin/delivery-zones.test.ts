// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  deliveryZone: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  branchZone: {
    deleteMany: vi.fn(),
  },
  branch: {
    findMany: vi.fn(),
  },
  $transaction: vi.fn((fn: any) => fn(mockPrisma)),
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockAuthUser,
}));

vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn(),
}));

const mockHasPermission = vi.hoisted(() => vi.fn());
vi.mock("@/lib/rbac", () => ({
  hasPermission: mockHasPermission,
}));

import { GET, POST, PATCH, DELETE } from "@/app/api/admin/delivery-zones/route";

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

const customerUser = {
  id: 2, name: "Customer", phone: "01000000002", role: "CUSTOMER",
  email: null, customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

const zoneFixture = {
  id: 1,
  name: "المنطقة المركزية",
  city: "الخرطوم",
  areas: ["وسط الخرطوم", "السوق العربي"],
  deliveryFee: 5000,
  minOrder: 10000,
  estimatedDays: 1,
  isActive: true,
  branches: [{ branch: { id: 1, name: "الفرع الرئيسي" } }],
  _count: { orders: 15 },
  createdAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-01T00:00:00.000Z",
};

describe("Admin Delivery Zones API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockHasPermission.mockReturnValue(true);
  });

  describe("GET /api/admin/delivery-zones", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/delivery-zones"));
      expect(res.status).toBe(401);
    });

    it("returns zones list with branches and order counts", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.deliveryZone.findMany.mockResolvedValue([zoneFixture]);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/delivery-zones"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.zones).toHaveLength(1);
      expect(json.data.zones[0].name).toBe("المنطقة المركزية");
      expect(json.data.zones[0]._count.orders).toBe(15);
    });
  });

  describe("POST /api/admin/delivery-zones", () => {
    it("creates zone with name, areas, deliveryFee, minOrder, branchIds", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.deliveryZone.create.mockResolvedValue(zoneFixture);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/delivery-zones", {
          name: "المنطقة المركزية",
          areas: ["وسط الخرطوم", "السوق العربي"],
          deliveryFee: 5000,
          minOrder: 10000,
          branchIds: [1],
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
      expect(json.message).toBe("Delivery zone created");
      expect(mockPrisma.deliveryZone.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ name: "المنطقة المركزية" }),
        })
      );
    });

    it("returns 422 for invalid data", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/delivery-zones", { name: "" })
      );
      expect(res.status).toBe(422);
    });
  });

  describe("PATCH /api/admin/delivery-zones", () => {
    it("updates zone with branch reassignment", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.deliveryZone.update.mockResolvedValue(zoneFixture);

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/delivery-zones", {
          id: 1,
          name: "المنطقة الشمالية",
          branchIds: [2],
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("Delivery zone updated");
      expect(mockPrisma.branchZone.deleteMany).toHaveBeenCalledWith({
        where: { deliveryZoneId: 1 },
      });
    });
  });

  describe("DELETE /api/admin/delivery-zones", () => {
    it("deletes zone by id from searchParams", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.deliveryZone.delete.mockResolvedValue(zoneFixture);

      const res = await DELETE(
        createRequest("DELETE", "http://localhost:3000/api/admin/delivery-zones?id=1")
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("Delivery zone deleted");
      expect(mockPrisma.deliveryZone.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });
  });

  describe("RBAC", () => {
    it("rejects non-admin roles for POST", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      mockHasPermission.mockReturnValue(false);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/delivery-zones", {
          name: "Test",
          areas: [],
        })
      );
      expect(res.status).toBe(401);
    });

    it("rejects non-admin roles for PATCH", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      mockHasPermission.mockReturnValue(false);
      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/delivery-zones", {
          id: 1,
          name: "Test",
        })
      );
      expect(res.status).toBe(401);
    });

    it("rejects non-admin roles for DELETE", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      mockHasPermission.mockReturnValue(false);
      const res = await DELETE(
        createRequest("DELETE", "http://localhost:3000/api/admin/delivery-zones?id=1")
      );
      expect(res.status).toBe(401);
    });
  });
});
