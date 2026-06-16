// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  blogPost: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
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

import { GET, POST, PATCH, DELETE } from "@/app/api/admin/blog/route";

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

const postFixture = {
  id: 1,
  title: "مقال تجريبي",
  slug: "test-post",
  content: "محتوى المقال",
  excerpt: "ملخص",
  isPublished: true,
  category: "news",
  authorId: 1,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("Admin Blog API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/blog", () => {
    it("returns paginated blog posts", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.blogPost.findMany.mockResolvedValue([postFixture]);
      mockPrisma.blogPost.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/blog"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.posts).toHaveLength(1);
      expect(json.data.pagination.total).toBe(1);
    });

    it("filters by published status", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.blogPost.findMany.mockResolvedValue([]);
      mockPrisma.blogPost.count.mockResolvedValue(0);

      await GET(createRequest("GET", "http://localhost:3000/api/admin/blog?published=true"));

      const callArgs = mockPrisma.blogPost.findMany.mock.calls[0][0];
      expect(callArgs.where.isPublished).toBe(true);
    });

    it("returns empty list when no posts", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.blogPost.findMany.mockResolvedValue([]);
      mockPrisma.blogPost.count.mockResolvedValue(0);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/blog"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.posts).toEqual([]);
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/blog"));
      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/admin/blog", () => {
    it("creates a blog post successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.blogPost.create.mockResolvedValue(postFixture);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/blog", {
          title: "مقال جديد",
          slug: "new-post",
          content: "محتوى المقال",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
    });

    it("returns validation error when title/slug/content missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/blog", { title: "no slug" })
      );
      expect(res.status).toBe(422);
    });

    it("handles duplicate slug error", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const error = new Error("Unique constraint");
      (error as any).code = "P2002";
      mockPrisma.blogPost.create.mockRejectedValue(error);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/blog", {
          title: "مقال", slug: "existing", content: "محتوى",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(409);
      expect(json.errorCode).toBe("DUPLICATE_SLUG");
    });
  });

  describe("PATCH /api/admin/blog", () => {
    it("updates a blog post successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.blogPost.update.mockResolvedValue({ ...postFixture, title: "عنوان محدث" });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/blog", {
          id: 1,
          title: "عنوان محدث",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("returns error when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/blog", { title: "test" })
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("DELETE /api/admin/blog", () => {
    it("deletes a blog post successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.blogPost.delete.mockResolvedValue(postFixture);

      const res = await DELETE(
        createRequest("DELETE", "http://localhost:3000/api/admin/blog", { id: 1 })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("returns error when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await DELETE(
        createRequest("DELETE", "http://localhost:3000/api/admin/blog", {})
      );
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("Database error handling", () => {
    it("returns error on database failure", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.blogPost.findMany.mockRejectedValue(new Error("DB error"));

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/blog"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
