// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  user: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    count: vi.fn(),
  },
  order: {
    groupBy: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
const mockHashPassword = vi.hoisted(() => vi.fn().mockResolvedValue("hashed_password"));
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockAuthUser,
  hashPassword: mockHashPassword,
}));

vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));

vi.mock("@/lib/rbac", () => ({
  hasPermission: vi.fn((role: string) => role.includes("ADMIN")),
}));

vi.mock("@/lib/validations", () => ({
  userCreateSchema: {
    safeParse: vi.fn((data: unknown) => {
      const d = data as any;
      if (d && d.name && d.phone && d.password && d.role) {
        return { success: true, data: d };
      }
      return { success: false, error: { issues: [{ message: "Missing required fields" }] } };
    }),
  },
}));

import { GET as listUsers, POST as createUser, PATCH as updateUser, DELETE as deleteUser } from "@/app/api/admin/users/route";
import { GET as getUser, PATCH as patchUser } from "@/app/api/admin/users/[id]/route";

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

const superAdminUser = {
  id: 99, name: "Super", phone: "01000000099", role: "SUPER_ADMIN",
  email: null, customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

const userFixture = {
  id: 2,
  name: "مستخدم تجريبي",
  phone: "01000000001",
  email: null,
  role: "CUSTOMER",
  customerType: "B2C",
  isActive: true,
  isApprovedB2B: false,
  branchId: null,
  branch: null,
  createdAt: new Date().toISOString(),
  _count: { orders: 3 },
};

describe("Admin Users API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/users", () => {
    it("returns paginated users list with order aggregates", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findMany.mockResolvedValue([userFixture]);
      mockPrisma.user.count.mockResolvedValue(1);
      mockPrisma.order.groupBy.mockResolvedValue([
        { userId: 2, _sum: { totalAmount: 5000 }, _max: { createdAt: new Date() } },
      ]);

      const res = await listUsers(createRequest("GET", "http://localhost:3000/api/admin/users"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.users).toHaveLength(1);
      expect(json.data.users[0].totalSpent).toBe(5000);
      expect(json.data.pagination.total).toBe(1);
    });

    it("filters by role", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);
      mockPrisma.order.groupBy.mockResolvedValue([]);

      await listUsers(createRequest("GET", "http://localhost:3000/api/admin/users?role=CUSTOMER"));

      const callArgs = mockPrisma.user.findMany.mock.calls[0][0];
      expect(callArgs.where.role).toBe("CUSTOMER");
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await listUsers(createRequest("GET", "http://localhost:3000/api/admin/users"));
      expect(res.status).toBe(401);
    });

    it("handles empty users gracefully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count.mockResolvedValue(0);
      mockPrisma.order.groupBy.mockResolvedValue([]);

      const res = await listUsers(createRequest("GET", "http://localhost:3000/api/admin/users"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.users).toEqual([]);
    });
  });

  describe("POST /api/admin/users", () => {
    it("creates a user successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({ id: 3, name: "مستخدم جديد", phone: "01000000002", email: null, role: "CUSTOMER", branchId: null, createdAt: new Date().toISOString() });

      const res = await createUser(
        createRequest("POST", "http://localhost:3000/api/admin/users", {
          name: "مستخدم جديد",
          phone: "01000000002",
          password: "password123",
          role: "CUSTOMER",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
      expect(mockHashPassword).toHaveBeenCalledWith("password123");
    });

    it("returns validation error for missing fields", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await createUser(
        createRequest("POST", "http://localhost:3000/api/admin/users", { name: "test" })
      );
      expect(res.status).toBe(422);
    });

    it("returns 409 when phone already exists", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findUnique.mockResolvedValue(userFixture);

      const res = await createUser(
        createRequest("POST", "http://localhost:3000/api/admin/users", {
          name: "مستخدم",
          phone: "01000000001",
          password: "password123",
          role: "CUSTOMER",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(409);
      expect(json.success).toBe(false);
    });
  });

  describe("PATCH /api/admin/users (body-based)", () => {
    it("updates a user successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.update.mockResolvedValue({ id: 2, name: "اسم محدث", phone: "01000000001", email: null, role: "CUSTOMER", isActive: true });

      const res = await updateUser(
        createRequest("PATCH", "http://localhost:3000/api/admin/users", { id: 2, name: "اسم محدث" })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("returns error when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await updateUser(
        createRequest("PATCH", "http://localhost:3000/api/admin/users", { name: "test" })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("GET /api/admin/users/[id]", () => {
    it("returns user details by id", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findUnique.mockResolvedValue(userFixture);

      const req = createRequest("GET", "http://localhost:3000/api/admin/users/2");
      const res = await getUser(req, { params: Promise.resolve({ id: "2" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.user.name).toBe("مستخدم تجريبي");
    });

    it("returns 404 for non-existent user", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const req = createRequest("GET", "http://localhost:3000/api/admin/users/999");
      const res = await getUser(req, { params: Promise.resolve({ id: "999" }) });
      const json = await res.json();

      expect(res.status).toBe(404);
      expect(json.success).toBe(false);
    });
  });

  describe("PATCH /api/admin/users/[id]", () => {
    it("updates user by id route", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.update.mockResolvedValue({ id: 2, name: "اسم محدث", phone: "01000000001", email: null, role: "CUSTOMER", isActive: true });

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/users/2", { name: "اسم محدث" });
      const res = await patchUser(req, { params: Promise.resolve({ id: "2" }) });
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("hashes password when updating password", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.update.mockResolvedValue({ id: 2, name: "test", phone: "01000000001", email: null, role: "CUSTOMER", isActive: true });

      const req = createRequest("PATCH", "http://localhost:3000/api/admin/users/2", { password: "newpassword" });
      const res = await patchUser(req, { params: Promise.resolve({ id: "2" }) });

      expect(res.status).toBe(200);
      expect(mockHashPassword).toHaveBeenCalledWith("newpassword");
    });
  });

  describe("DELETE /api/admin/users", () => {
    it("deletes a user successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findUnique.mockResolvedValue({ role: "CUSTOMER" });
      mockPrisma.user.delete.mockResolvedValue({ id: 2 });

      const res = await deleteUser(
        createRequest("DELETE", "http://localhost:3000/api/admin/users", { id: 2 })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("returns error when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await deleteUser(
        createRequest("DELETE", "http://localhost:3000/api/admin/users", {}))
      ;
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("prevents non-super-admin from deleting super admin", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findUnique.mockResolvedValue({ role: "SUPER_ADMIN" });

      const res = await deleteUser(
        createRequest("DELETE", "http://localhost:3000/api/admin/users", { id: 99 })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("Database error handling", () => {
    it("returns error on database failure", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findMany.mockRejectedValue(new Error("DB error"));

      const res = await listUsers(createRequest("GET", "http://localhost:3000/api/admin/users"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
