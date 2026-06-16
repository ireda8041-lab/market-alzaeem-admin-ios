// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  category: {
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
  categorySchema: {
    safeParse: vi.fn((data: unknown) => {
      if (data && typeof data === "object" && "name" in (data as any) && (data as any).name) {
        return { success: true, data };
      }
      return { success: false, error: { issues: [{ message: "Name is required" }] } };
    }),
  },
}));

import { GET, POST, PATCH, DELETE } from "@/app/api/admin/categories/route";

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

const categoryFixture = {
  id: 1,
  name: "مواد غذائية",
  slug: "food",
  isActive: true,
  sortOrder: 0,
  _count: { products: 10 },
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("Admin Categories API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/categories", () => {
    it("returns paginated categories list", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.category.findMany.mockResolvedValue([categoryFixture]);
      mockPrisma.category.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/categories"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.categories).toHaveLength(1);
      expect(json.data.categories[0].name).toBe("مواد غذائية");
    });

    it("returns empty list when no categories", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.category.findMany.mockResolvedValue([]);
      mockPrisma.category.count.mockResolvedValue(0);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/categories"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.categories).toEqual([]);
      expect(json.data.pagination.total).toBe(0);
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/categories"));
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/admin/categories", () => {
    it("creates a category successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.category.findUnique.mockResolvedValue(null);
      mockPrisma.category.create.mockResolvedValue(categoryFixture);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/categories", {
          name: "مواد غذائية",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
    });

    it("returns validation error for invalid data", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/categories", { name: "" })
      );
      expect(res.status).toBe(422);
    });

    it("handles duplicate slug by appending timestamp", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.category.findUnique.mockResolvedValue(categoryFixture);
      mockPrisma.category.create.mockResolvedValue({ ...categoryFixture, slug: "food-1234567890" });

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/categories", { name: "مواد غذائية" })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
    });
  });

  describe("PATCH /api/admin/categories", () => {
    it("updates a category successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.category.update.mockResolvedValue({ ...categoryFixture, name: "اسم محدث" });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/categories", {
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
        createRequest("PATCH", "http://localhost:3000/api/admin/categories", { name: "test" })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("DELETE /api/admin/categories", () => {
    it("soft deletes category", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.category.update.mockResolvedValue({ ...categoryFixture, isActive: false });

      const res = await DELETE(
        createRequest("DELETE", "http://localhost:3000/api/admin/categories?id=1")
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockPrisma.category.update).toHaveBeenCalledWith(
        expect.objectContaining({ data: { isActive: false } })
      );
    });

    it("returns error when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await DELETE(createRequest("DELETE", "http://localhost:3000/api/admin/categories"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("Database error handling", () => {
    it("returns error on database failure", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.category.findMany.mockRejectedValue(new Error("DB error"));

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/categories"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
