// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindMany = vi.hoisted(() => vi.fn());
const mockCacheGet = vi.hoisted(() => vi.fn().mockResolvedValue(null));
const mockCacheSet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({ prisma: { branch: { findMany: mockFindMany } } }));
vi.mock("@/lib/cache", () => ({ cacheGet: mockCacheGet, cacheSet: mockCacheSet, CACHE_KEYS: { branches: "branches" } }));
vi.mock("@/lib/api-response", () => ({
  successResponse: (data: unknown, msg?: string) => new Response(JSON.stringify({ success: true, data, message: msg }), { status: 200, headers: { "Content-Type": "application/json" } }),
  errorResponse: (msg: string) => new Response(JSON.stringify({ success: false, error: msg }), { status: 400, headers: { "Content-Type": "application/json" } }),
}));

function createRequest() {
  return new Request("http://localhost:3000/api/branches");
}

import { GET } from "@/app/api/branches/route";

describe("Branches API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("returns active branches", async () => {
    mockFindMany.mockResolvedValue([
      { id: 1, name: "الفرع الرئيسي", phone: "01000000001", address: "القاهرة", city: "القاهرة" },
      { id: 2, name: "فرع الإسكندرية", phone: "01000000002", address: "الإسكندرية", city: "الإسكندرية" },
    ]);

    const res = await GET(createRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.branches).toHaveLength(2);
    expect(body.data.branches[0].city).toBe("القاهرة");
  });

  it("uses cached data when available", async () => {
    mockCacheGet.mockResolvedValueOnce({ branches: [{ id: 1, name: "مخزن" }] });

    const res = await GET(createRequest());
    const body = await res.json();

    expect(body.data.branches[0].name).toBe("مخزن");
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("handles empty branches", async () => {
    mockFindMany.mockResolvedValue([]);

    const res = await GET(createRequest());
    const body = await res.json();

    expect(body.data.branches).toEqual([]);
  });

  it("handles database errors", async () => {
    mockFindMany.mockRejectedValue(new Error("DB error"));

    const res = await GET(createRequest());
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.success).toBe(false);
  });
});
