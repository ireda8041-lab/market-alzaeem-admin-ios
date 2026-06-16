// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  fcmToken: {
    findMany: vi.fn(),
    count: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

const mockHasPermission = vi.hoisted(() => vi.fn());
vi.mock("@/lib/rbac", () => ({ hasPermission: mockHasPermission }));

import { GET as listTokens, DELETE as deleteTokens } from "@/app/api/admin/fcm-tokens/route";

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

const fcmTokenFixture = {
  id: 1,
  userId: 2,
  token: "fcm-token-abc-123",
  device: "Xiaomi Redmi Note 12",
  platform: "Android",
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  user: { id: 2, name: "مستخدم", phone: "01000000001", role: "CUSTOMER" },
};

const oldTokenFixture = {
  ...fcmTokenFixture,
  id: 2,
  updatedAt: new Date(Date.now() - 70 * 24 * 60 * 60 * 1000).toISOString(),
};

describe("Admin FCM Tokens API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/fcm-tokens", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await listTokens(createRequest("GET", "http://localhost:3000/api/admin/fcm-tokens"));
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await listTokens(createRequest("GET", "http://localhost:3000/api/admin/fcm-tokens"));
      expect(res.status).toBe(401);
    });

    it("returns paginated FCM tokens with user info", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.fcmToken.findMany.mockResolvedValue([fcmTokenFixture]);
      mockPrisma.fcmToken.count.mockResolvedValueOnce(1).mockResolvedValueOnce(0);

      const res = await listTokens(createRequest("GET", "http://localhost:3000/api/admin/fcm-tokens?page=1&limit=20"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.tokens).toHaveLength(1);
      expect(json.data.tokens[0].token).toBe("fcm-token-abc-123");
      expect(json.data.tokens[0].user.name).toBe("مستخدم");
      expect(json.data.invalidCount).toBe(0);
      expect(json.data.pagination.page).toBe(1);
      expect(json.data.pagination.limit).toBe(20);
      expect(json.data.pagination.total).toBe(1);
    });

    it("returns invalidCount for tokens older than 60 days", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.fcmToken.findMany.mockResolvedValue([fcmTokenFixture, oldTokenFixture]);
      mockPrisma.fcmToken.count.mockResolvedValueOnce(2).mockResolvedValueOnce(1);

      const res = await listTokens(createRequest("GET", "http://localhost:3000/api/admin/fcm-tokens"));
      const json = await res.json();

      expect(json.data.invalidCount).toBe(1);
    });

    it("uses default pagination when no params", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.fcmToken.findMany.mockResolvedValue([]);
      mockPrisma.fcmToken.count.mockResolvedValue(0).mockResolvedValue(0);

      const res = await listTokens(createRequest("GET", "http://localhost:3000/api/admin/fcm-tokens"));
      const json = await res.json();

      expect(json.data.pagination.page).toBe(1);
      expect(json.data.pagination.limit).toBe(50);
    });

    it("returns empty list when no tokens exist", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.fcmToken.findMany.mockResolvedValue([]);
      mockPrisma.fcmToken.count.mockResolvedValue(0).mockResolvedValue(0);

      const res = await listTokens(createRequest("GET", "http://localhost:3000/api/admin/fcm-tokens"));
      const json = await res.json();

      expect(json.data.tokens).toEqual([]);
      expect(json.data.pagination.total).toBe(0);
    });
  });

  describe("DELETE /api/admin/fcm-tokens", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await deleteTokens(createRequest("DELETE", "http://localhost:3000/api/admin/fcm-tokens?id=1"));
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await deleteTokens(createRequest("DELETE", "http://localhost:3000/api/admin/fcm-tokens?id=1"));
      expect(res.status).toBe(401);
    });

    it("deletes a single token by id", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.fcmToken.delete.mockResolvedValue(fcmTokenFixture);

      const res = await deleteTokens(createRequest("DELETE", "http://localhost:3000/api/admin/fcm-tokens?id=1"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.message).toBe("Token removed");
      expect(mockPrisma.fcmToken.delete).toHaveBeenCalledWith({ where: { id: 1 } });
    });

    it("bulk deletes invalid tokens when clearInvalid=true", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.fcmToken.deleteMany.mockResolvedValue({ count: 3 });

      const res = await deleteTokens(createRequest("DELETE", "http://localhost:3000/api/admin/fcm-tokens?clearInvalid=true"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.removed).toBe(3);
      expect(json.message).toBe("Invalid tokens cleaned up");
      expect(mockPrisma.fcmToken.deleteMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { updatedAt: expect.objectContaining({ lt: expect.any(Date) }) } })
      );
    });

    it("returns error when neither id nor clearInvalid is provided", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      const res = await deleteTokens(createRequest("DELETE", "http://localhost:3000/api/admin/fcm-tokens"));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });
  });
});
