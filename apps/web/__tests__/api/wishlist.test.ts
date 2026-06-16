// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindMany = vi.hoisted(() => vi.fn());
const mockFindUnique = vi.hoisted(() => vi.fn());
const mockCreate = vi.hoisted(() => vi.fn());
const mockDeleteMany = vi.hoisted(() => vi.fn());
const mockGetAuthUser = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: {
    wishlistItem: { findMany: mockFindMany, findUnique: mockFindUnique, create: mockCreate, deleteMany: mockDeleteMany },
  },
}));
vi.mock("@/lib/auth", () => ({ getAuthUser: mockGetAuthUser }));
vi.mock("@/lib/api-response", () => ({
  successResponse: (data: unknown, msg?: string, status = 200) =>
    new Response(JSON.stringify({ success: true, data, message: msg }), { status, headers: { "Content-Type": "application/json" } }),
  errorResponse: (msg: string) =>
    new Response(JSON.stringify({ success: false, error: msg }), { status: 400, headers: { "Content-Type": "application/json" } }),
  unauthorizedResponse: () =>
    new Response(JSON.stringify({ success: false, error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } }),
}));

import { GET, POST, DELETE } from "@/app/api/wishlist/route";

function createRequest(url: string, init?: RequestInit) {
  return new Request(url, init);
}

describe("Wishlist API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  describe("GET", () => {
    it("returns wishlist items", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindMany.mockResolvedValueOnce([
        { id: 1, userId: 1, productId: 10, product: { id: 10, name: "Product A", slug: "product-a", price: 100, wholesalePrice: null, imageUrl: null, stock: 5, isActive: true } },
        { id: 2, userId: 1, productId: 20, product: { id: 20, name: "Product B", slug: "product-b", price: 200, wholesalePrice: 150, imageUrl: "img.jpg", stock: 10, isActive: true } },
      ]);

      const res = await GET(createRequest("http://localhost:3000/api/wishlist"));
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.wishlist).toHaveLength(2);
      expect(body.data.count).toBe(2);
      expect(mockFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { userId: 1 } }));
    });

    it("handles empty wishlist", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindMany.mockResolvedValueOnce([]);

      const res = await GET(createRequest("http://localhost:3000/api/wishlist"));
      const body = await res.json();

      expect(body.data.wishlist).toEqual([]);
      expect(body.data.count).toBe(0);
    });

    it("returns unauthorized without auth", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await GET(createRequest("http://localhost:3000/api/wishlist"));

      expect(res.status).toBe(401);
    });

    it("handles database errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindMany.mockRejectedValueOnce(new Error("DB error"));

      const res = await GET(createRequest("http://localhost:3000/api/wishlist"));

      expect(res.status).toBe(400);
    });
  });

  describe("POST", () => {
    it("adds item to wishlist", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindUnique.mockResolvedValueOnce(null);
      mockCreate.mockResolvedValueOnce({ id: 1, userId: 1, productId: 10 });

      const res = await POST(
        createRequest("http://localhost:3000/api/wishlist", {
          method: "POST",
          body: JSON.stringify({ productId: 10 }),
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(201);
      expect(body.success).toBe(true);
      expect(mockCreate).toHaveBeenCalledWith({ data: { userId: 1, productId: 10 } });
    });

    it("rejects duplicate (409)", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindUnique.mockResolvedValueOnce({ id: 5, userId: 1, productId: 10 });

      const res = await POST(
        createRequest("http://localhost:3000/api/wishlist", {
          method: "POST",
          body: JSON.stringify({ productId: 10 }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("Already in wishlist");
    });

    it("validates productId is required", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });

      const res = await POST(
        createRequest("http://localhost:3000/api/wishlist", {
          method: "POST",
          body: JSON.stringify({}),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });

    it("returns unauthorized without auth", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await POST(
        createRequest("http://localhost:3000/api/wishlist", {
          method: "POST",
          body: JSON.stringify({ productId: 10 }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(401);
    });
  });

  describe("DELETE", () => {
    it("removes item from wishlist", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockDeleteMany.mockResolvedValueOnce({ count: 1 });

      const res = await DELETE(
        createRequest("http://localhost:3000/api/wishlist", {
          method: "DELETE",
          body: JSON.stringify({ productId: 10 }),
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(mockDeleteMany).toHaveBeenCalledWith({ where: { userId: 1, productId: 10 } });
    });

    it("validates productId is required", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });

      const res = await DELETE(
        createRequest("http://localhost:3000/api/wishlist", {
          method: "DELETE",
          body: JSON.stringify({}),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });

    it("returns unauthorized without auth", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await DELETE(
        createRequest("http://localhost:3000/api/wishlist", {
          method: "DELETE",
          body: JSON.stringify({ productId: 10 }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(401);
    });

    it("handles database errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockDeleteMany.mockRejectedValueOnce(new Error("DB error"));

      const res = await DELETE(
        createRequest("http://localhost:3000/api/wishlist", {
          method: "DELETE",
          body: JSON.stringify({ productId: 10 }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });
  });
});
