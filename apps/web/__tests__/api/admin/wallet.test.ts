// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  wallet: {
    findUnique: vi.fn(),
  },
  walletTransaction: {
    findMany: vi.fn(),
    count: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

const mockAuthUser = vi.hoisted(() => vi.fn());
vi.mock("@/lib/auth", () => ({ getAuthUser: mockAuthUser }));

const mockHasPermission = vi.hoisted(() => vi.fn());
vi.mock("@/lib/rbac", () => ({ hasPermission: mockHasPermission }));

import { GET as getWallet } from "@/app/api/admin/wallet/route";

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

const walletFixture = {
  id: 1,
  userId: 2,
  balance: 1500.5,
  points: 500,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const transactionFixture = {
  id: 1,
  walletId: 1,
  type: "CREDIT",
  amount: 200,
  description: "تم إيداع رصيد",
  referenceType: "ORDER",
  referenceId: "1001",
  createdAt: new Date().toISOString(),
};

describe("Admin Wallet API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("GET /api/admin/wallet", () => {
    it("returns 401 for unauthenticated requests", async () => {
      mockAuthUser.mockResolvedValue(null);
      const res = await getWallet(createRequest("GET", "http://localhost:3000/api/admin/wallet?userId=2"));
      expect(res.status).toBe(401);
    });

    it("returns 401 when hasPermission returns false", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(false);
      const res = await getWallet(createRequest("GET", "http://localhost:3000/api/admin/wallet?userId=2"));
      expect(res.status).toBe(401);
    });

    it("returns error when userId is missing", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      const res = await getWallet(createRequest("GET", "http://localhost:3000/api/admin/wallet"));
      const json = await res.json();
      expect(res.status).toBe(400);
      expect(json.success).toBe(false);
    });

    it("returns null wallet when not found", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.wallet.findUnique.mockResolvedValue(null);

      const res = await getWallet(createRequest("GET", "http://localhost:3000/api/admin/wallet?userId=999"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.wallet).toBeNull();
      expect(json.data.transactions).toEqual([]);
      expect(json.data.total).toBe(0);
    });

    it("returns wallet with balance, points, and paginated transactions", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.wallet.findUnique.mockResolvedValue(walletFixture);
      mockPrisma.walletTransaction.findMany.mockResolvedValue([transactionFixture]);
      mockPrisma.walletTransaction.count.mockResolvedValue(1);

      const res = await getWallet(createRequest("GET", "http://localhost:3000/api/admin/wallet?userId=2"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.success).toBe(true);
      expect(json.data.wallet.balance).toBe(1500.5);
      expect(json.data.wallet.points).toBe(500);
      expect(json.data.transactions).toHaveLength(1);
      expect(json.data.transactions[0].type).toBe("CREDIT");
      expect(json.data.total).toBe(1);
    });

    it("passes pagination params to walletTransaction queries", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.wallet.findUnique.mockResolvedValue(walletFixture);
      mockPrisma.walletTransaction.findMany.mockResolvedValue([]);
      mockPrisma.walletTransaction.count.mockResolvedValue(0);

      await getWallet(createRequest("GET", "http://localhost:3000/api/admin/wallet?userId=2&page=2&limit=10"));

      const findManyArgs = mockPrisma.walletTransaction.findMany.mock.calls[0][0];
      expect(findManyArgs.skip).toBe(10);
      expect(findManyArgs.take).toBe(10);
      expect(findManyArgs.where.walletId).toBe(1);
    });

    it("finds wallet by correct userId", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.wallet.findUnique.mockResolvedValue(walletFixture);
      mockPrisma.walletTransaction.findMany.mockResolvedValue([]);
      mockPrisma.walletTransaction.count.mockResolvedValue(0);

      await getWallet(createRequest("GET", "http://localhost:3000/api/admin/wallet?userId=2"));

      expect(mockPrisma.wallet.findUnique).toHaveBeenCalledWith({ where: { userId: 2 } });
    });

    it("returns 200 with empty transactions when wallet has no activity", async () => {
      mockAuthUser.mockResolvedValue(adminUser);
      mockHasPermission.mockReturnValue(true);
      mockPrisma.wallet.findUnique.mockResolvedValue(walletFixture);
      mockPrisma.walletTransaction.findMany.mockResolvedValue([]);
      mockPrisma.walletTransaction.count.mockResolvedValue(0);

      const res = await getWallet(createRequest("GET", "http://localhost:3000/api/admin/wallet?userId=2"));
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.data.transactions).toEqual([]);
      expect(json.data.total).toBe(0);
    });
  });
});
