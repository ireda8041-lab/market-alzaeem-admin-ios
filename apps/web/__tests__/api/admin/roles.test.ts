// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  rolePermission: {
    findMany: vi.fn(),
    deleteMany: vi.fn(),
    createMany: vi.fn(),
  },
  permission: {
    findMany: vi.fn(),
    createMany: vi.fn(),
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

const mockHasPermission = vi.hoisted(() => vi.fn());
const mockGetRolePermissions = vi.hoisted(() => vi.fn());
vi.mock("@/lib/rbac", () => ({
  hasPermission: mockHasPermission,
  getRolePermissions: mockGetRolePermissions,
}));

import { GET, PUT } from "@/app/api/admin/roles/route";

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

const dbPerms = [
  { role: "ADMIN", permission: { id: 1, name: "products.view" } },
  { role: "ADMIN", permission: { id: 2, name: "orders.view" } },
];

const allPerms = [
  { id: 1, name: "products.view", description: "products.view" },
  { id: 2, name: "orders.view", description: "orders.view" },
  { id: 3, name: "settings.update", description: "settings.update" },
];

describe("Admin Roles API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/roles", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/roles"));
      expect(res.status).toBe(401);
    });

    it("returns roles with dbPermissions, defaultPermissions, mergedPermissions and allPermissions list", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.rolePermission.findMany.mockResolvedValue(dbPerms);
      mockPrisma.permission.findMany.mockResolvedValue(allPerms);
      mockGetRolePermissions.mockImplementation((role: string) => {
        const map: Record<string, string[]> = {
          SUPER_ADMIN: ["all"],
          ADMIN: ["products.view", "orders.view"],
          MANAGER: ["orders.view"],
          BRANCH_MANAGER: ["orders.view"],
          ACCOUNTANT: ["orders.view"],
          INVENTORY_MANAGER: ["products.view"],
          DELIVERY_MANAGER: ["orders.view"],
          DELIVERY_AGENT: ["orders.view"],
          SALES_REP: ["products.view"],
          CUSTOMER: [],
          B2B_CUSTOMER: [],
        };
        return map[role] || [];
      });

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/roles"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.roles).toBeInstanceOf(Array);
      expect(json.data.allPermissions).toEqual(allPerms);

      const adminRole = json.data.roles.find((r: { role: string }) => r.role === "ADMIN");
      expect(adminRole).toBeDefined();
      expect(adminRole.dbPermissions).toEqual(["products.view", "orders.view"]);
      expect(adminRole.defaultPermissions).toEqual(["products.view", "orders.view"]);
      expect(adminRole.mergedPermissions).toEqual(["products.view", "orders.view"]);
    });

    it("rejects non-admin via RBAC", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      mockHasPermission.mockReturnValue(false);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/roles"));
      expect(res.status).toBe(401);
    });
  });

  describe("PUT /api/admin/roles", () => {
    it("updates role permissions (deletes old, creates new, creates missing permissions)", async () => {
      const newPerms = ["products.view", "orders.view", "settings.update"];
      const existingPermsForLookup = [
        { id: 1, name: "products.view", description: "products.view" },
        { id: 2, name: "orders.view", description: "orders.view" },
      ];

      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);

      mockPrisma.permission.findMany
        .mockResolvedValueOnce(existingPermsForLookup)
        .mockResolvedValueOnce(allPerms);
      mockPrisma.rolePermission.deleteMany.mockResolvedValue({ count: 2 });
      mockPrisma.rolePermission.createMany.mockResolvedValue({ count: 3 });

      const res = await PUT(
        createRequest("PUT", "http://localhost:3000/api/admin/roles", {
          role: "ADMIN",
          permissions: newPerms,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.role).toBe("ADMIN");
      expect(json.data.permissions).toEqual(newPerms);

      expect(mockPrisma.permission.createMany).toHaveBeenCalledWith({
        data: [{ name: "settings.update", description: "settings.update" }],
        skipDuplicates: true,
      });
      expect(mockPrisma.rolePermission.deleteMany).toHaveBeenCalledWith({ where: { role: "ADMIN" } });
      expect(mockPrisma.rolePermission.createMany).toHaveBeenCalledWith({
        data: [
          { role: "ADMIN", permissionId: 1 },
          { role: "ADMIN", permissionId: 2 },
          { role: "ADMIN", permissionId: 3 },
        ],
      });
    });

    it("returns 400 when role or permissions missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);

      const res = await PUT(
        createRequest("PUT", "http://localhost:3000/api/admin/roles", { role: "ADMIN" })
      );
      expect(res.status).toBe(400);

      const res2 = await PUT(
        createRequest("PUT", "http://localhost:3000/api/admin/roles", { permissions: [] })
      );
      expect(res2.status).toBe(400);
    });

    it("rejects non-admin via RBAC", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      mockHasPermission.mockReturnValue(false);
      const res = await PUT(
        createRequest("PUT", "http://localhost:3000/api/admin/roles", {
          role: "ADMIN",
          permissions: ["products.view"],
        })
      );
      expect(res.status).toBe(401);
    });
  });
});
