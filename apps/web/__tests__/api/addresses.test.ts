// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindMany = vi.hoisted(() => vi.fn());
const mockCreate = vi.hoisted(() => vi.fn());
const mockUpdateMany = vi.hoisted(() => vi.fn());
const mockGetAuthUser = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: {
    address: { findMany: mockFindMany, create: mockCreate, updateMany: mockUpdateMany },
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
  validationErrorResponse: (msg: string) =>
    new Response(JSON.stringify({ success: false, error: msg }), { status: 422, headers: { "Content-Type": "application/json" } }),
  notFoundResponse: (msg: string) =>
    new Response(JSON.stringify({ success: false, error: msg }), { status: 404, headers: { "Content-Type": "application/json" } }),
}));
vi.mock("@/lib/validations", () => ({
  addressSchema: {
    safeParse: (data: unknown) => {
      if (data && typeof data === "object" && "fullAddress" in (data as Record<string, unknown>)) {
        return { success: true, data };
      }
      return { success: false, error: { issues: [{ message: "Address is required" }] } };
    },
  },
}));

import { GET, POST } from "@/app/api/addresses/route";

function createRequest(url: string, init?: RequestInit) {
  return new Request(url, init);
}

describe("Addresses API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  describe("GET", () => {
    it("returns user addresses", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindMany.mockResolvedValueOnce([
        { id: 1, title: "Home", fullAddress: "123 Main St", city: "Cairo", area: "Downtown", isDefault: true },
        { id: 2, title: "Work", fullAddress: "456 Work Rd", city: "Cairo", area: "Heliopolis", isDefault: false },
      ]);

      const res = await GET(createRequest("http://localhost:3000/api/addresses"));
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(body.data.addresses).toHaveLength(2);
      expect(mockFindMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 1 } }),
      );
    });

    it("handles empty addresses", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindMany.mockResolvedValueOnce([]);

      const res = await GET(createRequest("http://localhost:3000/api/addresses"));
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.data.addresses).toEqual([]);
    });

    it("returns unauthorized without auth", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await GET(createRequest("http://localhost:3000/api/addresses"));

      expect(res.status).toBe(401);
      const body = await res.json();
      expect(body.success).toBe(false);
    });

    it("handles database errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockFindMany.mockRejectedValueOnce(new Error("DB error"));

      const res = await GET(createRequest("http://localhost:3000/api/addresses"));

      expect(res.status).toBe(400);
    });
  });

  describe("POST", () => {
    const validAddress = {
      title: "Home",
      fullAddress: "123 Main St",
      city: "Cairo",
      area: "Downtown",
      isDefault: true,
    };

    it("creates address and unsets others when isDefault", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockUpdateMany.mockResolvedValueOnce({ count: 2 });
      mockCreate.mockResolvedValueOnce({ id: 1, ...validAddress, userId: 1 });

      const res = await POST(
        createRequest("http://localhost:3000/api/addresses", {
          method: "POST",
          body: JSON.stringify(validAddress),
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(201);
      expect(body.success).toBe(true);
      expect(mockUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: 1 }, data: { isDefault: false } }),
      );
      expect(mockCreate).toHaveBeenCalledWith(
        expect.objectContaining({ data: expect.objectContaining({ userId: 1, fullAddress: "123 Main St" }) }),
      );
    });

    it("does not unset defaults when isDefault is false", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockCreate.mockResolvedValueOnce({ id: 2, ...validAddress, isDefault: false, userId: 1 });

      const res = await POST(
        createRequest("http://localhost:3000/api/addresses", {
          method: "POST",
          body: JSON.stringify({ ...validAddress, isDefault: false }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(201);
      expect(mockUpdateMany).not.toHaveBeenCalled();
    });

    it("validates input - missing fullAddress", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });

      const res = await POST(
        createRequest("http://localhost:3000/api/addresses", {
          method: "POST",
          body: JSON.stringify({ title: "Home" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(422);
    });

    it("returns unauthorized without auth", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await POST(
        createRequest("http://localhost:3000/api/addresses", {
          method: "POST",
          body: JSON.stringify(validAddress),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(401);
    });

    it("handles database errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockUpdateMany.mockRejectedValueOnce(new Error("DB error"));

      const res = await POST(
        createRequest("http://localhost:3000/api/addresses", {
          method: "POST",
          body: JSON.stringify(validAddress),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });
  });
});
