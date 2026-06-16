// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockFindMany = vi.hoisted(() => vi.fn());
const mockUpsert = vi.hoisted(() => vi.fn());
const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockHasPermission = vi.hoisted(() => vi.fn());
const mockCacheGet = vi.hoisted(() => vi.fn().mockResolvedValue(null));
const mockCacheSet = vi.hoisted(() => vi.fn());
const mockCacheDel = vi.hoisted(() => vi.fn());

vi.mock("@/lib/prisma", () => ({
  prisma: { setting: { findMany: mockFindMany, upsert: mockUpsert } },
}));
vi.mock("@/lib/auth", () => ({ getAuthUser: mockGetAuthUser }));
vi.mock("@/lib/rbac", () => ({ hasPermission: mockHasPermission }));
vi.mock("@/lib/cache", () => ({ cacheGet: mockCacheGet, cacheSet: mockCacheSet, cacheDel: mockCacheDel, CACHE_KEYS: { settings: (g: string) => `settings:${g}` } }));
vi.mock("@/lib/validations", () => ({
  settingSchema: { safeParse: (data: unknown) => ({ success: true, data }) },
}));
vi.mock("@/lib/api-response", () => ({
  successResponse: (data: unknown, msg?: string) => new Response(JSON.stringify({ success: true, data, message: msg }), { status: 200, headers: { "Content-Type": "application/json" } }),
  errorResponse: (msg: string) => new Response(JSON.stringify({ success: false, error: msg }), { status: 400, headers: { "Content-Type": "application/json" } }),
  unauthorizedResponse: () => new Response(JSON.stringify({ success: false, error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } }),
}));

import { GET, PATCH } from "@/app/api/settings/route";

describe("Settings API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  function createRequest(method = "GET", body?: unknown) {
    return new Request(`http://localhost:3000/api/settings?group=general`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
  }

  describe("GET", () => {
    it("returns settings by group", async () => {
      mockFindMany.mockResolvedValue([
        { key: "site_name", value: "ماركت الزعيم" },
        { key: "site_description", value: "أفضل متجر" },
      ]);

      const res = await GET(createRequest());
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.settings.site_name).toBe("ماركت الزعيم");
      expect(json.data.settings.site_description).toBe("أفضل متجر");
    });

    it("returns cached settings when available", async () => {
      mockCacheGet.mockResolvedValueOnce({ site_name: "مخزن" });

      const res = await GET(createRequest());
      const json = await res.json();

      expect(json.data.settings.site_name).toBe("مخزن");
      expect(mockFindMany).not.toHaveBeenCalled();
    });

    it("handles database errors", async () => {
      mockFindMany.mockRejectedValue(new Error("DB error"));

      const res = await GET(createRequest());
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });

  describe("PATCH", () => {
    it("requires authentication", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await PATCH(createRequest("PATCH", { site_name: "قيمة جديدة" }));
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.success).toBe(false);
    });

    it("requires settings.update permission", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ role: "CUSTOMER" });
      mockHasPermission.mockReturnValueOnce(false);

      const res = await PATCH(createRequest("PATCH", { site_name: "قيمة جديدة" }));
      const json = await res.json();

      expect(res.status).toBe(401);
    });

    it("updates settings and invalidates cache", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ role: "ADMIN" });
      mockHasPermission.mockReturnValueOnce(true);
      mockUpsert.mockResolvedValue({ key: "site_name", value: "قيمة جديدة", group: "general" });

      const res = await PATCH(createRequest("PATCH", { site_name: "قيمة جديدة", group: "general" }));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockUpsert).toHaveBeenCalled();
      expect(mockCacheDel).toHaveBeenCalledWith("settings:general");
    });

    it("handles update errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ role: "ADMIN" });
      mockHasPermission.mockReturnValueOnce(true);
      mockUpsert.mockRejectedValue(new Error("DB error"));

      const res = await PATCH(createRequest("PATCH", { site_name: "قيمة جديدة", group: "general" }));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
