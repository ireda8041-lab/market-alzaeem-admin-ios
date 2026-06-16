// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  notification: {
    findMany: vi.fn(),
    count: vi.fn(),
    createMany: vi.fn(),
    deleteMany: vi.fn(),
  },
  user: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockAuthUser,
}));

const mockHasPermission = vi.hoisted(() => vi.fn());
vi.mock("@/lib/rbac", () => ({
  hasPermission: mockHasPermission,
}));

vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn(),
}));

vi.mock("@/lib/firebase", () => ({
  sendPushNotification: vi.fn(),
}));

vi.mock("@/lib/notifications", () => ({
  createNotification: vi.fn(),
}));

import { GET as listNotifications, POST as sendNotification, DELETE as clearNotifications } from "@/app/api/admin/notifications/route";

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

const customerUser = {
  id: 2, name: "Customer", phone: "01000000002", role: "CUSTOMER",
  email: null, customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

const notificationFixture = {
  id: 1,
  title: "Test Notification",
  body: "This is a test notification body",
  type: "SYSTEM",
  userId: 1,
  data: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

describe("Admin Notifications API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/notifications", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await listNotifications(createRequest("GET", "http://localhost:3000/api/admin/notifications"));
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await listNotifications(createRequest("GET", "http://localhost:3000/api/admin/notifications"));
      expect(res.status).toBe(401);
    });

    it("returns paginated notifications list", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.notification.findMany.mockResolvedValue([notificationFixture]);
      mockPrisma.notification.count.mockResolvedValue(1);

      const res = await listNotifications(createRequest("GET", "http://localhost:3000/api/admin/notifications?page=1&limit=30"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.notifications).toHaveLength(1);
      expect(json.data.notifications[0].title).toBe("Test Notification");
      expect(json.data.pagination.total).toBe(1);
      expect(json.data.pagination.totalPages).toBe(1);
    });

    it("filters by type when provided", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.notification.findMany.mockResolvedValue([{ ...notificationFixture, type: "PROMOTION" }]);
      mockPrisma.notification.count.mockResolvedValue(1);

      const res = await listNotifications(createRequest("GET", "http://localhost:3000/api/admin/notifications?type=PROMOTION"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(mockPrisma.notification.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { type: "PROMOTION" } })
      );
    });

    it("returns empty list when no notifications exist", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.notification.findMany.mockResolvedValue([]);
      mockPrisma.notification.count.mockResolvedValue(0);

      const res = await listNotifications(createRequest("GET", "http://localhost:3000/api/admin/notifications"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.notifications).toHaveLength(0);
      expect(json.data.pagination.total).toBe(0);
    });
  });

  describe("POST /api/admin/notifications", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await sendNotification(
        createRequest("POST", "http://localhost:3000/api/admin/notifications", {
          title: "Test", body: "Test body",
        })
      );
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await sendNotification(
        createRequest("POST", "http://localhost:3000/api/admin/notifications", {
          title: "Test", body: "Test body",
        })
      );
      expect(res.status).toBe(401);
    });

    it("returns 422 for missing required fields", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      const res = await sendNotification(
        createRequest("POST", "http://localhost:3000/api/admin/notifications", {})
      );
      expect(res.status).toBe(422);
    });

    it("returns 422 for empty title", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      const res = await sendNotification(
        createRequest("POST", "http://localhost:3000/api/admin/notifications", {
          title: "", body: "Test body",
        })
      );
      expect(res.status).toBe(422);
    });

    it("sends notification to a specific user", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findUnique.mockResolvedValue({
        id: 3, fcmTokens: [{ token: "fcm-token-1" }],
      });

      const res = await sendNotification(
        createRequest("POST", "http://localhost:3000/api/admin/notifications", {
          title: "Test Title",
          body: "Test body content",
          type: "SYSTEM",
          userId: 3,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.sentTo).toBe(1);
      expect(json.data.pushAttempted).toBe(1);
      expect(json.message).toBe("Notification sent");
    });

    it("sends notification to a role", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findMany.mockResolvedValue([
        { id: 1, fcmTokens: [{ token: "token-1" }] },
        { id: 2, fcmTokens: [{ token: "token-2" }] },
      ]);

      const res = await sendNotification(
        createRequest("POST", "http://localhost:3000/api/admin/notifications", {
          title: "Role Notification",
          body: "Sent to role",
          type: "SYSTEM",
          role: "DELIVERY_AGENT",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.sentTo).toBe(2);
      expect(json.data.pushAttempted).toBe(2);
    });

    it("sends notification to all users", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findMany
        .mockResolvedValueOnce([{ id: 1 }, { id: 2 }, { id: 3 }])
        .mockResolvedValueOnce([
          { id: 1, fcmTokens: [{ token: "token-1" }] },
          { id: 2, fcmTokens: [{ token: "token-2" }] },
        ]);

      const res = await sendNotification(
        createRequest("POST", "http://localhost:3000/api/admin/notifications", {
          title: "Broadcast",
          body: "To all active users",
          type: "PROMOTION",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.sentTo).toBe(3);
      expect(json.data.pushAttempted).toBe(2);
    });

    it("handles non-existent userId gracefully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const res = await sendNotification(
        createRequest("POST", "http://localhost:3000/api/admin/notifications", {
          title: "Ghost User",
          body: "User does not exist",
          userId: 999,
        })
      );
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.sentTo).toBe(0);
      expect(json.data.pushAttempted).toBe(0);
    });
  });

  describe("DELETE /api/admin/notifications", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await clearNotifications(createRequest("DELETE", "http://localhost:3000/api/admin/notifications"));
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await clearNotifications(createRequest("DELETE", "http://localhost:3000/api/admin/notifications"));
      expect(res.status).toBe(401);
    });

    it("clears all notifications by default", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.notification.deleteMany.mockResolvedValue({ count: 5 });

      const res = await clearNotifications(createRequest("DELETE", "http://localhost:3000/api/admin/notifications"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.deleted).toBe(5);
      expect(json.message).toBe("Notifications cleared");
      expect(mockPrisma.notification.deleteMany).toHaveBeenCalledWith({ where: {} });
    });

    it("clears admin_only notifications", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
      mockPrisma.notification.deleteMany.mockResolvedValue({ count: 3 });

      const res = await clearNotifications(createRequest("DELETE", "http://localhost:3000/api/admin/notifications?scope=admin_only"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.deleted).toBe(3);
      expect(mockPrisma.notification.deleteMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { userId: { in: [1, 2] } } })
      );
    });

    it("clears notifications before a given date", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.notification.deleteMany.mockResolvedValue({ count: 10 });

      const res = await clearNotifications(createRequest("DELETE", "http://localhost:3000/api/admin/notifications?beforeDate=2025-01-01T00:00:00.000Z"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.deleted).toBe(10);
      expect(mockPrisma.notification.deleteMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { createdAt: { lt: new Date("2025-01-01T00:00:00.000Z") } } })
      );
    });

    it("clears admin_only notifications before a given date", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.user.findMany.mockResolvedValue([{ id: 1 }]);
      mockPrisma.notification.deleteMany.mockResolvedValue({ count: 1 });

      const res = await clearNotifications(createRequest("DELETE", "http://localhost:3000/api/admin/notifications?scope=admin_only&beforeDate=2025-06-01T00:00:00.000Z"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.deleted).toBe(1);
    });
  });
});
