// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  setting: {
    findMany: vi.fn(),
    upsert: vi.fn(),
  },
  auditLog: {
    create: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

vi.mock("@/lib/rbac", () => ({
  hasPermission: vi.fn((role: string) => role.includes("ADMIN")),
}));

import { GET, PUT, PATCH } from "@/app/api/admin/settings/route";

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

describe("Admin Settings API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/settings", () => {
    it("returns grouped settings with defaults", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.setting.findMany.mockResolvedValue([
        { key: "name", value: "متجري", group: "store" },
        { key: "currency", value: "EGP", group: "store" },
      ]);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/settings"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.store).toBeDefined();
      expect(json.data.store.name).toBe("متجري");
      expect(json.data.store.currency).toBe("EGP");
    });

    it("returns default values for missing settings", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.setting.findMany.mockResolvedValue([]);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/settings"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.store.name).toBe("ماركت الزعيم");
      expect(json.data.store.currency).toBe("EGP");
      expect(json.data.store.tax_percentage).toBe(14);
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/settings"));
      expect(res.status).toBe(401);
    });
  });

  describe("PUT /api/admin/settings", () => {
    it("updates settings successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.setting.upsert.mockResolvedValue({ key: "name", value: "اسم جديد", group: "store" });

      const res = await PUT(
        createRequest("PUT", "http://localhost:3000/api/admin/settings", {
          store: { name: "اسم جديد", currency: "USD" },
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockPrisma.setting.upsert).toHaveBeenCalledTimes(2);
    });

    it("creates audit log when updates are made", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.setting.upsert.mockResolvedValue({ key: "name", value: "اسم جديد", group: "store" });

      await PUT(
        createRequest("PUT", "http://localhost:3000/api/admin/settings", {
          store: { name: "اسم جديد" },
        })
      );

      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ action: "SETTINGS_UPDATE" }),
        })
      );
    });
  });

  describe("PATCH /api/admin/settings", () => {
    it("updates settings via PATCH as well", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.setting.upsert.mockResolvedValue({ key: "name", value: "محدث", group: "store" });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/settings", {
          store: { name: "محدث" },
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
    });

    it("handles empty update body gracefully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/settings", {})
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockPrisma.auditLog.create).not.toHaveBeenCalled();
    });
  });

  describe("Database error handling", () => {
    it("returns error on database failure", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.setting.findMany.mockRejectedValue(new Error("DB error"));

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/settings"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
