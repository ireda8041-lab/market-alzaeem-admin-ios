// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindMany = vi.hoisted(() => vi.fn());
const mockCacheGet = vi.hoisted(() => vi.fn().mockResolvedValue(null));
const mockCacheSet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({ prisma: { category: { findMany: mockFindMany } } }));
vi.mock("@/lib/cache", () => ({ cacheGet: mockCacheGet, cacheSet: mockCacheSet, CACHE_KEYS: { categories: "categories" } }));
vi.mock("@/lib/api-response", () => ({
  cachedResponse: (data: unknown, _msg: string, _ttl: number) => new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { "Content-Type": "application/json" } }),
  errorResponse: (msg: string) => new Response(JSON.stringify({ success: false, error: msg }), { status: 400, headers: { "Content-Type": "application/json" } }),
}));

function createRequest() {
  return new Request("http://localhost:3000/api/categories");
}

import { GET } from "@/app/api/categories/route";

describe("Categories API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it("returns categories from database", async () => {
    mockFindMany.mockResolvedValue([
      { id: 1, name: "ألبان", slug: "dairy", imageUrl: null, description: null, _count: { products: 5 } },
      { id: 2, name: "مخبوزات", slug: "bakery", imageUrl: null, description: null, _count: { products: 3 } },
    ]);

    const res = await GET(createRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.success).toBe(true);
    expect(body.data.categories).toHaveLength(2);
    expect(body.data.categories[0].name).toBe("ألبان");
    expect(mockFindMany).toHaveBeenCalledWith(expect.objectContaining({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }));
  });

  it("returns cached categories when available", async () => {
    mockCacheGet.mockResolvedValueOnce({ categories: [{ id: 1, name: "مخزنة", slug: "cached" }] });

    const res = await GET(createRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.categories[0].name).toBe("مخزنة");
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("handles empty categories", async () => {
    mockFindMany.mockResolvedValue([]);

    const res = await GET(createRequest());
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.categories).toEqual([]);
  });

  it("handles database errors gracefully", async () => {
    mockFindMany.mockRejectedValue(new Error("DB error"));

    const res = await GET(createRequest());
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.success).toBe(false);
  });
});
