// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  setting: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn(),
}));

import { GET, PATCH } from "@/app/api/admin/loyalty/settings/route";

function createRequest(method: string, url: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
}

const DEFAULT_SETTINGS = {
  pointsPerKwd: 10, bronzeCashback: 0.005, silverCashback: 0.01,
  goldCashback: 0.02, platinumCashback: 0.035,
  bronzeThreshold: 0, silverThreshold: 500, goldThreshold: 2000, platinumThreshold: 5000,
  referralReward: 100, minPointsRedeem: 100, isActive: true,
};

const adminUser = {
  id: 1, name: "Admin", phone: "01000000000", role: "ADMIN",
  email: null, customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

const customerUser = {
  id: 2, name: "Customer", phone: "01000000002", role: "CUSTOMER",
  email: null, customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

describe("Admin Loyalty Settings API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/loyalty/settings", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/loyalty/settings"));
      expect(res.status).toBe(401);
    });

    it("returns loyalty settings from database", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const dbValue = { ...DEFAULT_SETTINGS, pointsPerKwd: 20, isActive: false };
      mockPrisma.setting.findUnique.mockResolvedValue({ key: "loyalty", value: dbValue });

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/loyalty/settings"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.settings.pointsPerKwd).toBe(20);
      expect(json.data.settings.isActive).toBe(false);
      expect(mockPrisma.setting.findUnique).toHaveBeenCalledWith({ where: { key: "loyalty" } });
    });

    it("returns default settings when not set in database", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.setting.findUnique.mockResolvedValue(null);

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/loyalty/settings"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.settings).toEqual(DEFAULT_SETTINGS);
    });
  });

  describe("PATCH /api/admin/loyalty/settings", () => {
    it("updates loyalty settings successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const existing = { key: "loyalty", value: DEFAULT_SETTINGS };
      const updatedValue = { ...DEFAULT_SETTINGS, pointsPerKwd: 15, referralReward: 200 };
      mockPrisma.setting.findUnique.mockResolvedValue(existing);
      mockPrisma.setting.upsert.mockResolvedValue({ key: "loyalty", value: updatedValue });

      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/loyalty/settings", {
          pointsPerKwd: 15,
          referralReward: 200,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.settings.pointsPerKwd).toBe(15);
      expect(json.data.settings.referralReward).toBe(200);
      expect(mockPrisma.setting.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { key: "loyalty" },
          update: expect.objectContaining({
            value: expect.objectContaining({ pointsPerKwd: 15, referralReward: 200 }),
          }),
        })
      );
    });

    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/loyalty/settings", {
          pointsPerKwd: 15,
        })
      );
      expect(res.status).toBe(401);
    });
  });

  describe("RBAC", () => {
    it("rejects non-admin role for GET", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/loyalty/settings"));
      expect(res.status).toBe(401);
    });

    it("rejects non-admin role for PATCH", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      const res = await PATCH(
        createRequest("PATCH", "http://localhost:3000/api/admin/loyalty/settings", {
          pointsPerKwd: 15,
        })
      );
      expect(res.status).toBe(401);
    });
  });
});
