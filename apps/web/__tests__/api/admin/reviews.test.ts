// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  productReview: {
    findMany: vi.fn(),
    count: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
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
vi.mock("@/lib/rbac", () => ({
  hasPermission: mockHasPermission,
}));

import { GET, PATCH, DELETE } from "@/app/api/admin/reviews/route";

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

const reviewFixture = {
  id: 1, rating: 5, comment: "منتج رائع", isApproved: false,
  userId: 1, productId: 1,
  createdAt: new Date().toISOString(),
  user: { id: 1, name: "أحمد", phone: "01000000001" },
  product: { id: 1, name: "منتج تجريبي", slug: "mntg-tjryby", imageUrl: null },
};

describe("Admin Reviews API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/reviews", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/reviews"));
      expect(res.status).toBe(401);
    });

    it("returns paginated reviews with user and product info", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.productReview.findMany.mockResolvedValue([reviewFixture]);
      mockPrisma.productReview.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/reviews?page=1&limit=20"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.reviews).toHaveLength(1);
      expect(json.data.reviews[0].comment).toBe("منتج رائع");
      expect(json.data.reviews[0].user.name).toBe("أحمد");
      expect(json.data.reviews[0].product.name).toBe("منتج تجريبي");
      expect(json.data.pagination.total).toBe(1);
    });

    it("filters by approved=true", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.productReview.findMany.mockResolvedValue([{ ...reviewFixture, isApproved: true }]);
      mockPrisma.productReview.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/reviews?approved=true"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(mockPrisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { isApproved: true } })
      );
    });

    it("filters by approved=false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.productReview.findMany.mockResolvedValue([reviewFixture]);
      mockPrisma.productReview.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/reviews?approved=false"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(mockPrisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { isApproved: false } })
      );
    });

    it("filters by productId", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.productReview.findMany.mockResolvedValue([reviewFixture]);
      mockPrisma.productReview.count.mockResolvedValue(1);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/reviews?productId=1"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(mockPrisma.productReview.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { productId: 1 } })
      );
    });
  });

  describe("PATCH /api/admin/reviews", () => {
    it("approves a review", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.productReview.update.mockResolvedValue({ ...reviewFixture, isApproved: true });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/reviews", { id: 1, isApproved: true })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("تم قبول التقييم");
      expect(mockPrisma.productReview.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { isApproved: true },
      });
    });

    it("rejects a review", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.productReview.update.mockResolvedValue({ ...reviewFixture, isApproved: false });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/reviews", { id: 1, isApproved: false })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("تم رفض التقييم");
    });

    it("returns 400 when id is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/reviews", { isApproved: true })
      );
      expect(res.status).toBe(400);
    });
  });

  describe("DELETE /api/admin/reviews", () => {
    it("removes review by id from searchParams", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.productReview.delete.mockResolvedValue(reviewFixture);

      const res = await DELETE(createRequest("DELETE", "http://localhost:3000/api/admin/reviews?id=1"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("تم حذف التقييم");
      expect(mockPrisma.productReview.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });
  });

  describe("RBAC", () => {
    it("rejects non-admin roles", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      mockHasPermission.mockReturnValue(false);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/reviews"));
      expect(res.status).toBe(401);
    });
  });
});
