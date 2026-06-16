// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  user: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
  },
  order: {
    groupBy: vi.fn(),
    count: vi.fn(),
    aggregate: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
const mockHashPassword = vi.hoisted(() => vi.fn().mockResolvedValue("hashed_password"));
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockAuthUser,
  hashPassword: mockHashPassword,
}));

vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn() }));

vi.mock("@/lib/rbac", () => ({
  hasPermission: vi.fn((role: string) => role.includes("ADMIN")),
}));

import { GET, POST } from "@/app/api/admin/delivery-agents/route";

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

const customerUser = {
  id: 2, name: "Customer", phone: "01000000002", role: "CUSTOMER",
  email: null, customerType: "B2C", isActive: true,
  isApprovedB2B: false, branchId: null,
};

const agentFixture = {
  id: 3,
  name: "مناديب التوصيل",
  phone: "01000000003",
  email: null,
  role: "DELIVERY_AGENT",
  isActive: true,
  branchId: 1,
  branch: { id: 1, name: "الفرع الرئيسي" },
  createdAt: new Date().toISOString(),
};

const createdAgentFixture = {
  id: 4,
  name: "مناديب جديد",
  phone: "01000000004",
  role: "DELIVERY_AGENT",
  isActive: true,
  branchId: null,
  createdAt: new Date().toISOString(),
};

const existingUserFixture = {
  id: 5,
  name: "مستخدم موجود",
  phone: "01000000004",
  role: "CUSTOMER",
};

function setupGetsuccess() {
  mockAuthUser.mockResolvedValue(adminUser);
  mockPrisma.user.findMany.mockResolvedValue([agentFixture]);
  mockPrisma.user.count
    .mockResolvedValueOnce(1)   // total count
    .mockResolvedValueOnce(10)  // totalAgents
    .mockResolvedValueOnce(8);  // activeAgents
  mockPrisma.order.groupBy
    .mockResolvedValueOnce([{ deliveryAgentId: 3, _count: { id: 5 }, _sum: { totalAmount: 10000 } }])
    .mockResolvedValueOnce([{ deliveryAgentId: 3, _count: { id: 2 } }])
    .mockResolvedValueOnce([{ deliveryAgentId: 3, _count: { id: 20 } }])
    .mockResolvedValueOnce([{ deliveryAgentId: 3, _count: { id: 3 } }])
    .mockResolvedValueOnce([{ deliveryAgentId: 3, _sum: { totalAmount: 2500 } }]);
  mockPrisma.order.aggregate.mockResolvedValue({ _sum: { totalAmount: 5000 } });
  mockPrisma.order.count
    .mockResolvedValueOnce(5)   // onDelivery
    .mockResolvedValueOnce(12); // deliveredToday
}

describe("Admin Delivery Agents API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/delivery-agents", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/delivery-agents"));
      expect(res.status).toBe(401);
    });

    it("returns 401 for non-admin roles", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/delivery-agents"));
      expect(res.status).toBe(401);
    });

    it("returns paginated agents enriched with order stats", async () => {
      setupGetsuccess();

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/delivery-agents?page=1&limit=20"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.agents).toHaveLength(1);
      expect(json.data.agents[0].name).toBe("مناديب التوصيل");
      expect(json.data.agents[0].totalOrders).toBe(5);
      expect(json.data.agents[0].totalRevenue).toBe(10000);
      expect(json.data.agents[0].activeDeliveries).toBe(2);
      expect(json.data.agents[0].completedDeliveries).toBe(20);
      expect(json.data.agents[0].todayDeliveries).toBe(3);
      expect(json.data.agents[0].outstandingBalance).toBe(2500);
      expect(json.data.pagination.total).toBe(1);
      expect(json.data.pagination.page).toBe(1);
      expect(json.data.pagination.totalPages).toBe(1);
    });

    it("returns stats summary", async () => {
      setupGetsuccess();

      const res = await GET(createRequest("GET", "http://localhost:3000/api/admin/delivery-agents"));
      const json = await res.json();

      expect(json.data.stats).toEqual({
        totalAgents: 10,
        activeAgents: 8,
        onDelivery: 5,
        deliveredToday: 12,
        totalOutstandingBalance: 5000,
      });
    });

    it("filters by search query", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0);
      mockPrisma.order.groupBy
        .mockResolvedValue([]);
      mockPrisma.order.aggregate.mockResolvedValue({ _sum: { totalAmount: null } });
      mockPrisma.order.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0);

      await GET(createRequest("GET", "http://localhost:3000/api/admin/delivery-agents?search=مناديب"));

      const callArgs = mockPrisma.user.findMany.mock.calls[0][0];
      expect(callArgs.where.OR).toBeDefined();
      expect(callArgs.where.OR[0].name.contains).toBe("مناديب");
    });

    it("filters by isActive", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findMany.mockResolvedValue([]);
      mockPrisma.user.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0);
      mockPrisma.order.groupBy
        .mockResolvedValue([]);
      mockPrisma.order.aggregate.mockResolvedValue({ _sum: { totalAmount: null } });
      mockPrisma.order.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(0);

      await GET(createRequest("GET", "http://localhost:3000/api/admin/delivery-agents?isActive=true"));

      const callArgs = mockPrisma.user.findMany.mock.calls[0][0];
      expect(callArgs.where.isActive).toBe(true);
    });
  });

  describe("POST /api/admin/delivery-agents", () => {
    it("creates a delivery agent successfully", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue(createdAgentFixture);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/delivery-agents", {
          name: "مناديب جديد",
          phone: "01000000004",
          password: "password123",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json.success).toBe(true);
      expect(json.message).toBe("تم إضافة المندوب");
      expect(json.data.agent.name).toBe("مناديب جديد");
      expect(mockHashPassword).toHaveBeenCalledWith("password123");
      expect(mockPrisma.user.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            role: "DELIVERY_AGENT",
            cart: { create: {} },
          }),
        })
      );
    });

    it("returns 422 for missing required fields", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/delivery-agents", {
          name: "ن",
        })
      );
      expect(res.status).toBe(422);
    });

    it("returns 422 for short password", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/delivery-agents", {
          name: "مندوب",
          phone: "01000000005",
          password: "12345",
        })
      );
      expect(res.status).toBe(422);
    });

    it("returns 409 when phone already exists", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockPrisma.user.findUnique.mockResolvedValue(existingUserFixture);

      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/delivery-agents", {
          name: "مناديب مكرر",
          phone: "01000000004",
          password: "password123",
        })
      );
      const json = await res.json();

      expect(res.status).toBe(409);
      expect(json.success).toBe(false);
    });

    it("returns 401 for non-admin roles", async () => {
      mockAuthUser.mockResolvedValue(customerUser);
      const res = await POST(
        createRequest("POST", "http://localhost:3000/api/admin/delivery-agents", {
          name: "مناديب",
          phone: "01000000006",
          password: "password123",
        })
      );
      expect(res.status).toBe(401);
    });
  });
});
