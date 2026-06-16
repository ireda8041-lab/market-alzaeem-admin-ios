// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  vendor: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
  },
  commissionTransaction: {
    findMany: vi.fn(),
    count: vi.fn(),
    updateMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockAuthUser,
}));

vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn(),
}));

import { GET as listVendors, POST as createVendor } from "@/app/api/admin/vendors/route";
import { GET as getVendor, PATCH as updateVendor, DELETE as deleteVendor } from "@/app/api/admin/vendors/[id]/route";
import { GET as listCommissions, PATCH as updateCommissions } from "@/app/api/admin/vendors/[id]/commission/route";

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

const vendorFixture = {
  id: 1,
  companyName: "شركة الأزهر للمواد الغذائية",
  contactName: "أحمد علي",
  phone: "01000000001",
  email: "ahmed@test.com",
  commissionPct: 5,
  isActive: true,
  branchId: 1,
  branch: { id: 1, name: "الفرع الرئيسي" },
  _count: { products: 10, commissions: 5 },
  products: [
    { id: 1, name: "منتج تجريبي", price: 100, stock: 50, category: { id: 1, name: "مواد غذائية" } },
  ],
  commissions: [
    { id: 1, orderId: 1, amount: 50, rate: 5, status: "PENDING", createdAt: new Date().toISOString(), order: { orderNumber: "ORD-001", totalAmount: 1000, createdAt: new Date().toISOString() } },
    { id: 2, orderId: 2, amount: 75, rate: 5, status: "PAID", createdAt: new Date().toISOString(), order: { orderNumber: "ORD-002", totalAmount: 1500, createdAt: new Date().toISOString() } },
  ],
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("Admin Vendors API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/vendors", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await listVendors(createRequest("GET", "http://localhost:3000/api/admin/vendors"));
      expect(res.status).toBe(401);
    });

    it("returns 401 for non-admin roles", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      const res = await listVendors(createRequest("GET", "http://localhost:3000/api/admin/vendors"));
      expect(res.status).toBe(401);
    });

    it("returns paginated vendors list", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.vendor.findMany.mockResolvedValue([vendorFixture]);
      mockPrisma.vendor.count.mockResolvedValue(1);

      const res = await listVendors(createRequest("GET", "http://localhost:3000/api/admin/vendors?page=1&limit=20"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.vendors).toHaveLength(1);
      expect(json.data.vendors[0].companyName).toBe("شركة الأزهر للمواد الغذائية");
      expect(json.data.pagination.total).toBe(1);
    });
  });

  describe("POST /api/admin/vendors", () => {
    it("creates a vendor successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.vendor.create.mockResolvedValue({ ...vendorFixture, id: 2 });

      const res = await createVendor(
        createRequest("POST", "http://localhost:3000/api/admin/vendors", {
          companyName: "مورد جديد",
          contactName: "محمد",
          phone: "01000000002",
          commissionPct: 3,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
      expect(json.message).toBe("تم إنشاء المورد بنجاح");
    });

    it("returns 422 for invalid data", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await createVendor(
        createRequest("POST", "http://localhost:3000/api/admin/vendors", {
          companyName: "",
          contactName: "",
          phone: "",
        })
      );
      expect(res.status).toBe(422);
    });
  });

  describe("GET /api/admin/vendors/[id]", () => {
    it("returns vendor details", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.vendor.findUnique.mockResolvedValue(vendorFixture);

      const req = createRequest("GET", `http://localhost:3000/api/admin/vendors/1`);
      const res = await getVendor(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.vendor.companyName).toBe("شركة الأزهر للمواد الغذائية");
      expect(json.data.stats.totalCommissionTransactions).toBe(5);
    });

    it("returns 404 for non-existent vendor", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.vendor.findUnique.mockResolvedValue(null);

      const req = createRequest("GET", `http://localhost:3000/api/admin/vendors/999`);
      const res = await getVendor(req, { params: Promise.resolve({ id: "999" }) });
      expect(res.status).toBe(404);
    });
  });

  describe("PATCH /api/admin/vendors/[id]", () => {
    it("updates vendor successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.vendor.update.mockResolvedValue({ ...vendorFixture, companyName: "اسم محدث" });

      const req = createRequest("PATCH", `http://localhost:3000/api/admin/vendors/1`, { companyName: "اسم محدث" });
      const res = await updateVendor(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("تم تحديث المورد بنجاح");
    });
  });

  describe("DELETE /api/admin/vendors/[id]", () => {
    it("soft deletes vendor by setting isActive to false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.vendor.update.mockResolvedValue({ ...vendorFixture, isActive: false });

      const req = createRequest("DELETE", `http://localhost:3000/api/admin/vendors/1`);
      const res = await deleteVendor(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("تم تعطيل المورد بنجاح");
      expect(mockPrisma.vendor.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { isActive: false } })
      );
    });
  });

  describe("RBAC", () => {
    it("rejects non-admin roles for create", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      const res = await createVendor(
        createRequest("POST", "http://localhost:3000/api/admin/vendors", {
          companyName: "Test",
          contactName: "Test",
          phone: "01000000003",
        })
      );
      expect(res.status).toBe(401);
    });
  });

  describe("Commission endpoints", () => {
    it("GET commissions for a vendor", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.commissionTransaction.findMany.mockResolvedValue(vendorFixture.commissions);
      mockPrisma.commissionTransaction.count.mockResolvedValue(2);

      const req = createRequest("GET", `http://localhost:3000/api/admin/vendors/1/commission`);
      const res = await listCommissions(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.commissions).toHaveLength(2);
    });

    it("PATCH marks commissions as PAID", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.commissionTransaction.updateMany.mockResolvedValue({ count: 2 });

      const req = createRequest("PATCH", `http://localhost:3000/api/admin/vendors/1/commission`, {
        commissionIds: [1, 2],
        status: "PAID",
      });
      const res = await updateCommissions(req, { params: Promise.resolve({ id: "1" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.updatedCount).toBe(2);
    });
  });
});
