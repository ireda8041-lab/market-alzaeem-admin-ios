// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";

const mockPrisma = vi.hoisted(() => ({
  user: {
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
  },
  wallet: {
    findUnique: vi.fn(),
  },
  b2BProfile: {
    findUnique: vi.fn(),
  },
  notification: {
    count: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ prisma: mockPrisma }));

vi.mock("@/lib/auth", () => ({
  hashPassword: vi.fn().mockResolvedValue("$2b$12$hashedpassword"),
  comparePassword: vi.fn(),
  generateAccessToken: vi.fn().mockReturnValue("mock-access-token"),
  generateRefreshToken: vi.fn().mockReturnValue("mock-refresh-token"),
  verifyAccessToken: vi.fn(),
  verifyRefreshToken: vi.fn(),
  setRefreshTokenCookie: vi.fn().mockResolvedValue(undefined),
  setAccessTokenCookie: vi.fn().mockResolvedValue(undefined),
  clearRefreshTokenCookie: vi.fn().mockResolvedValue(undefined),
  clearAccessTokenCookie: vi.fn().mockResolvedValue(undefined),
  getRefreshTokenFromCookie: vi.fn(),
  getAuthUser: vi.fn(),
  AUTH_TOKEN_COOKIE: "auth_token",
}));

import { POST as register } from "@/app/api/auth/register/route";
import { POST as login } from "@/app/api/auth/login/route";
import { GET as me } from "@/app/api/auth/me/route";
import { POST as refresh } from "@/app/api/auth/refresh/route";

function createRequest(method: string, url: string, body?: unknown, headers?: Record<string, string>) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe("Auth API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("POST /api/auth/register", () => {
    const validPayload = {
      name: "Test User",
      phone: "01000000001",
      password: "password123",
    };

    it("registers a new user successfully", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);
      mockPrisma.user.create.mockResolvedValue({
        id: 1,
        name: "Test User",
        phone: "01000000001",
        email: null,
        role: "CUSTOMER",
        customerType: "B2C",
        isApprovedB2B: false,
      });

      const req = createRequest("POST", "http://localhost:3000/api/auth/register", validPayload);
      const res = await register(req);
      const data = await res.json();

      expect(res.status).toBe(201);
      expect(data.success).toBe(true);
      expect(data.data.user.name).toBe("Test User");
      expect(data.data.accessToken).toBe("mock-access-token");
    });

    it("returns validation error for invalid payload", async () => {
      const req = createRequest("POST", "http://localhost:3000/api/auth/register", {
        name: "AB",
        phone: "",
        password: "12",
      });
      const res = await register(req);
      const data = await res.json();

      expect(res.status).toBe(422);
      expect(data.success).toBe(false);
      expect(data.errorCode).toBe("VALIDATION_ERROR");
    });

    it("returns conflict error for duplicate phone", async () => {
      mockPrisma.user.findUnique.mockResolvedValue({ id: 1, phone: "01000000001" });

      const req = createRequest("POST", "http://localhost:3000/api/auth/register", validPayload);
      const res = await register(req);
      const data = await res.json();

      expect(res.status).toBe(409);
      expect(data.success).toBe(false);
      expect(data.errorCode).toBe("PHONE_EXISTS");
    });
  });

  describe("POST /api/auth/login", () => {
    const validPayload = { phone: "01000000001", password: "password123" };
    const mockUser = {
      id: 1,
      name: "Test User",
      phone: "01000000001",
      email: null,
      password: "$2b$12$hashedpassword",
      role: "CUSTOMER",
      customerType: "B2C",
      isActive: true,
      isApprovedB2B: false,
      branchId: null,
    };

    it("logs in successfully with valid credentials", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      const { comparePassword } = await import("@/lib/auth");
      vi.mocked(comparePassword).mockResolvedValue(true);

      const req = createRequest("POST", "http://localhost:3000/api/auth/login", validPayload);
      const res = await login(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.accessToken).toBe("mock-access-token");
      expect(data.data.user).not.toHaveProperty("password");
    });

    it("returns unauthorized for wrong password", async () => {
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      const { comparePassword } = await import("@/lib/auth");
      vi.mocked(comparePassword).mockResolvedValue(false);

      const req = createRequest("POST", "http://localhost:3000/api/auth/login", validPayload);
      const res = await login(req);
      const data = await res.json();

      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.errorCode).toBe("UNAUTHORIZED");
    });

    it("returns 429 when account is locked", async () => {
      const accountLock = await import("@/lib/account-lock");
      vi.mocked(accountLock.checkAccountLocked).mockResolvedValue({ locked: true, remainingMinutes: 15 });

      const req = createRequest("POST", "http://localhost:3000/api/auth/login", validPayload);
      const res = await login(req);
      const data = await res.json();

      expect(res.status).toBe(429);
      expect(data.success).toBe(false);
      expect(data.errorCode).toBe("ACCOUNT_LOCKED");
    });
  });

  describe("GET /api/auth/me", () => {
    it("returns current user when authenticated", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue({
        id: 1,
        name: "Test User",
        phone: "01000000001",
        email: null,
        role: "CUSTOMER",
        customerType: "B2C",
        isActive: true,
        isApprovedB2B: false,
        branchId: null,
      });

      const req = createRequest("GET", "http://localhost:3000/api/auth/me");
      const res = await me(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.user.name).toBe("Test User");
    });

    it("returns unauthorized when no token", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.getAuthUser).mockResolvedValue(null);

      const req = createRequest("GET", "http://localhost:3000/api/auth/me");
      const res = await me(req);
      const data = await res.json();

      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
      expect(data.errorCode).toBe("UNAUTHORIZED");
    });
  });

  describe("POST /api/auth/refresh", () => {
    it("refreshes token successfully", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.verifyRefreshToken).mockReturnValue({ userId: 1, role: "CUSTOMER", branchId: null });
      vi.mocked(auth.getRefreshTokenFromCookie).mockResolvedValue("valid-refresh-token");
      vi.mocked(auth.generateRefreshToken).mockReturnValue("new-refresh-token");
      vi.mocked(auth.generateAccessToken).mockReturnValue("new-access-token");

      mockPrisma.user.findUnique.mockResolvedValue({
        id: 1,
        role: "CUSTOMER",
        branchId: null,
        refreshToken: "valid-refresh-token",
        isActive: true,
      });

      const req = createRequest("POST", "http://localhost:3000/api/auth/refresh", {});
      const res = await refresh(req);
      const data = await res.json();

      expect(res.status).toBe(200);
      expect(data.success).toBe(true);
      expect(data.data.accessToken).toBe("new-access-token");
    });

    it("returns unauthorized for expired refresh token", async () => {
      const auth = await import("@/lib/auth");
      vi.mocked(auth.verifyRefreshToken).mockImplementation(() => {
        throw new Error("jwt expired");
      });
      vi.mocked(auth.getRefreshTokenFromCookie).mockResolvedValue("expired-token");

      const req = createRequest("POST", "http://localhost:3000/api/auth/refresh", {});
      const res = await refresh(req);
      const data = await res.json();

      expect(res.status).toBe(401);
      expect(data.success).toBe(false);
    });
  });
});
