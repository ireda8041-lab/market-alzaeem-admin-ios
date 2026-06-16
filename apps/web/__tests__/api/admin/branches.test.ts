// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  branch: {
    findMany: vi.fn(),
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
  isAdminRole: vi.fn((role: string) => role.includes("ADMIN")),
}));

vi.mock("@/lib/validations", () => ({
  branchSchema: {
    safeParse: vi.fn((data: unknown) => {
      if (data && typeof data === "object" && "name" in (data as any) && (data as any).name) {
        return { success: true, data };
      }
      return { success: false, error: { issues: [{ message: "Name is required" }] } };
    }),
  },
}));

import { GET, POST, PATCH } from "@/app/api/admin/branches/route";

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

const branchFixture = {
  id: 1,
  name: "الفرع الرئيسي",
  address: "القاهرة",
  phone: "01000000001",
  isActive: true,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("Admin Branches API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/branches", () => {
    it("returns paginated branches list", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.branch.findMany.mockResolvedValue([branchFixture]);
      mockPrisma.branch.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/branches"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.branches).toHaveLength(1);
      expect(json.data.branches[0].name).toBe("الفرع الرئيسي");
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/branches"));
      expect(res.status).toBe(401);
    });

    it("handles empty branches gracefully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.branch.findMany.mockResolvedValue([]);
      mockPrisma.branch.count.mockResolvedValue(0);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/branches"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.branches).toEqual([]);
    });
  });

  describe("POST /api/admin/branches", () => {
    it("creates a branch successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.branch.create.mockResolvedValue(branchFixture);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/branches", {
          name: "فرع جديد",
          address: "الجيزة",
          phone: "01000000002",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
    });

    it("returns validation error for missing name", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/branches", { address: "test" })
      );
      expect(res.status).toBe(422);
    });
  });

  describe("PATCH /api/admin/branches", () => {
    it("updates a branch successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.branch.update.mockResolvedValue({ ...branchFixture, name: "اسم محدث" });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/branches", {
          id: 1,
          name: "اسم محدث",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("returns error when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/branches", { name: "test" })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("Database error handling", () => {
    it("returns error on database failure", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.branch.findMany.mockRejectedValue(new Error("DB error"));

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/branches"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
