// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindMany = vi.hoisted(() => vi.fn());
const mockCount = vi.hoisted(() => vi.fn());
const mockCacheGet = vi.hoisted(() => vi.fn().mockResolvedValue(null));
const mockCacheSet = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({ prisma: { blogPost: { findMany: mockFindMany, count: mockCount } } }));
vi.mock("@/lib/cache", () => ({ cacheGet: mockCacheGet, cacheSet: mockCacheSet, CACHE_KEYS: { blog: (p: number, l: number, c: string) => `blog:${p}:${l}:${c}` } }));
vi.mock("@/lib/api-response", () => ({
  successResponse: (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200, headers: { "Content-Type": "application/json" } }),
  errorResponse: (msg: string) => new Response(JSON.stringify({ success: false, error: msg }), { status: 400, headers: { "Content-Type": "application/json" } }),
}));

import { GET } from "@/app/api/blog/route";

describe("Blog API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  function createRequest(url: string) {
    return new Request(url);
  }

  it("returns paginated published posts", async () => {
    mockFindMany.mockResolvedValue([
      { id: 1, title: "أول مقال", slug: "first-post", excerpt: "مقتطف", imageUrl: null, category: "أخبار", tags: [], createdAt: new Date().toISOString(), views: 10 },
    ]);
    mockCount.mockResolvedValue(1);

    const res = await GET(createRequest("http://localhost:3000/api/blog?page=1&limit=10"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data.posts).toHaveLength(1);
    expect(body.data.posts[0].title).toBe("أول مقال");
    expect(body.data.pagination.total).toBe(1);
  });

  it("filters by category", async () => {
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    await GET(createRequest("http://localhost:3000/api/blog?category=أخبار"));

    expect(mockFindMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ category: "أخبار" }),
    }));
  });

  it("returns cached data when available", async () => {
    mockCacheGet.mockResolvedValueOnce({ posts: [{ id: 1, title: "مخزن" }], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } });

    const res = await GET(createRequest("http://localhost:3000/api/blog?page=1&limit=10"));
    const body = await res.json();

    expect(body.data.posts[0].title).toBe("مخزن");
    expect(mockFindMany).not.toHaveBeenCalled();
  });

  it("caches after database fetch", async () => {
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    await GET(createRequest("http://localhost:3000/api/blog?page=1&limit=10&category=أخبار"));

    expect(mockCacheSet).toHaveBeenCalledWith("blog:1:10:أخبار", expect.any(Object), 300);
  });

  it("handles empty blog", async () => {
    mockFindMany.mockResolvedValue([]);
    mockCount.mockResolvedValue(0);

    const res = await GET(createRequest("http://localhost:3000/api/blog"));
    const body = await res.json();

    expect(body.data.posts).toEqual([]);
    expect(body.data.pagination.total).toBe(0);
  });

  it("handles database errors", async () => {
    mockFindMany.mockRejectedValue(new Error("DB error"));

    const res = await GET(createRequest("http://localhost:3000/api/blog"));
    const body = await res.json();

    expect(res.status).toBe(400);
    expect(body.success).toBe(false);
  });
});
