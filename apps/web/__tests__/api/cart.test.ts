// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindUniqueCart = vi.hoisted(() => vi.fn());
const mockCreateCart = vi.hoisted(() => vi.fn());
const mockDeleteMany = vi.hoisted(() => vi.fn());
const mockGetAuthUser = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: {
    cart: { findUnique: mockFindUniqueCart, create: mockCreateCart },
    cartItem: { deleteMany: mockDeleteMany },
  },
}));
vi.mock("@/lib/auth", () => ({ getAuthUser: mockGetAuthUser }));
vi.mock("@/lib/api-response", () => {
  const success = (data: unknown, msg?: string) => new Response(JSON.stringify({ success: true, data, message: msg }), { status: 200, headers: { "Content-Type": "application/json" } });
  const error = (msg: string) => new Response(JSON.stringify({ success: false, error: msg }), { status: 400, headers: { "Content-Type": "application/json" } });
  const unauthorized = () => new Response(JSON.stringify({ success: false, error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } });
  return { successResponse: success, errorResponse: error, unauthorizedResponse: unauthorized, notFoundResponse: error, validationErrorResponse: error };
});

import { GET, DELETE } from "@/app/api/cart/route";

describe("Cart API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  function createRequest(method = "GET") {
    return new Request("http://localhost:3000/api/cart", { method, headers: { "Content-Type": "application/json" } });
  }

  describe("GET", () => {
    it("returns unauthorized for unauthenticated users", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await GET(createRequest());
      const body = await res.json();

      expect(res.status).toBe(401);
      expect(body.success).toBe(false);
    });

    it("creates cart if none exists", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1, customerType: "RETAIL", isApprovedB2B: false });
      mockFindUniqueCart.mockResolvedValueOnce(null);
      mockCreateCart.mockResolvedValueOnce({ id: 1, userId: 1, items: [] });

      const res = await GET(createRequest());
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(mockCreateCart).toHaveBeenCalledWith(expect.objectContaining({ data: { userId: 1 } }));
      expect(body.data.itemCount).toBe(0);
    });

    it("returns existing cart", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1, customerType: "RETAIL", isApprovedB2B: false });
      mockFindUniqueCart.mockResolvedValueOnce({
        id: 1, userId: 1, items: [
          { id: 1, quantity: 2, product: { id: 1, name: "منتج 1", slug: "product-1", price: 50, wholesalePrice: null, imageUrl: null, stock: 10, isActive: true } },
        ],
      });

      const res = await GET(createRequest());
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.data.itemCount).toBe(2);
      expect(body.data.cart.items).toHaveLength(1);
    });

    it("removes inactive products with warning", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1, customerType: "RETAIL", isApprovedB2B: false });
      mockFindUniqueCart.mockResolvedValueOnce({
        id: 1, userId: 1, items: [
          { id: 1, quantity: 1, product: { id: 1, name: "منتج غير نشط", slug: "inactive", price: 50, wholesalePrice: null, imageUrl: null, stock: 10, isActive: false } },
        ],
      });

      const res = await GET(createRequest());
      const body = await res.json();

      expect(body.data.cart.items).toHaveLength(0);
      expect(body.data.removedItems).toBeDefined();
    });

    it("handles database errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1, customerType: "RETAIL", isApprovedB2B: false });
      mockFindUniqueCart.mockRejectedValueOnce(new Error("DB error"));

      const res = await GET(createRequest());
      const body = await res.json();

      expect(res.status).toBe(400);
      expect(body.success).toBe(false);
    });
  });

  describe("DELETE", () => {
    it("clears existing cart", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindUniqueCart.mockResolvedValueOnce({ id: 1, userId: 1 });

      const res = await DELETE(createRequest("DELETE"));
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(mockDeleteMany).toHaveBeenCalledWith({ where: { cartId: 1 } });
    });

    it("handles empty cart", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindUniqueCart.mockResolvedValueOnce(null);

      const res = await DELETE(createRequest("DELETE"));

      expect(res.status).toBe(200);
      expect(mockDeleteMany).not.toHaveBeenCalled();
    });
  });
});
