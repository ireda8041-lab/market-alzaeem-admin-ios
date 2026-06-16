// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  auditLog: {
    findMany: vi.fn(),
    count: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

const mockIsAdminRole = vi.hoisted(() => vi.fn());
vi.mock("@/lib/rbac", () => ({ isAdminRole: mockIsAdminRole }));

import { GET as listAuditLogs } from "@/app/api/admin/audit-logs/route";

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

const auditLogFixture = {
  id: 1,
  action: "USER_CREATED",
  entity: "User",
  entityId: "2",
  userId: 1,
  details: null,
  oldValues: null,
  newValues: null,
  createdAt: new Date().toISOString(),
  user: { id: 1, name: "Admin", phone: "01000000000", role: "ADMIN" },
};

describe("Admin Audit Logs API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/audit-logs", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs"));
      expect(res.status).toBe(401);
    });

    it("returns 401 when isAdminRole returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(false);
      const res = await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs"));
      expect(res.status).toBe(401);
    });

    it("returns paginated audit logs", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([auditLogFixture]);
      mockPrisma.auditLog.count.mockResolvedValue(1);

      const res = await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs?page=1&limit=20"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.logs).toHaveLength(1);
      expect(json.data.logs[0].action).toBe("USER_CREATED");
      expect(json.data.pagination.page).toBe(1);
      expect(json.data.pagination.limit).toBe(20);
      expect(json.data.pagination.total).toBe(1);
      expect(json.data.pagination.totalPages).toBe(1);
    });

    it("filters by entity", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs?entity=Order"));

      const callArgs = mockPrisma.auditLog.findMany.mock.calls[0][0];
      expect(callArgs.where.entity).toBe("Order");
    });

    it("filters by action with case-insensitive contains", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs?action=created"));

      const callArgs = mockPrisma.auditLog.findMany.mock.calls[0][0];
      expect(callArgs.where.action).toEqual({ contains: "created", mode: "insensitive" });
    });

    it("filters by date range", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs?dateFrom=2026-01-01&dateTo=2026-06-01"));

      const callArgs = mockPrisma.auditLog.findMany.mock.calls[0][0];
      expect(callArgs.where.createdAt.gte).toBe("2026-01-01");
      expect(callArgs.where.createdAt.lte).toBe("2026-06-01T23:59:59.999Z");
    });

    it("filters by userId", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs?userId=5"));

      const callArgs = mockPrisma.auditLog.findMany.mock.calls[0][0];
      expect(callArgs.where.userId).toBe(5);
    });

    it("applies default pagination when no params provided", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([auditLogFixture]);
      mockPrisma.auditLog.count.mockResolvedValue(1);

      const res = await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs"));
      const json = await res.json();

      expect(json.data.pagination.page).toBe(1);
      expect(json.data.pagination.limit).toBe(50);
    });

    it("returns empty list when no logs exist", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      const res = await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.logs).toEqual([]);
      expect(json.data.pagination.total).toBe(0);
    });

    it("includes user details in each log entry", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([auditLogFixture]);
      mockPrisma.auditLog.count.mockResolvedValue(1);

      const res = await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs"));
      const json = await res.json();

      expect(json.data.logs[0].user).toBeDefined();
      expect(json.data.logs[0].user.name).toBe("Admin");
      expect(json.data.logs[0].user.role).toBe("ADMIN");
    });

    it("enforces max limit of 100", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockIsAdminRole.mockReturnValue(true);
      mockPrisma.auditLog.findMany.mockResolvedValue([]);
      mockPrisma.auditLog.count.mockResolvedValue(0);

      await listAuditLogs(createRequest("GET", "http://localhost:3000/api/admin/audit-logs?limit=999"));

      const callArgs = mockPrisma.auditLog.findMany.mock.calls[0][0];
      expect(callArgs.take).toBe(100);
    });
  });
});
