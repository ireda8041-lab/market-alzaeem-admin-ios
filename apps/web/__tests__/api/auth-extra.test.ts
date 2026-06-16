// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from "vitest";

const mockUserFindUnique = vi.hoisted(() => vi.fn());
const mockUserUpdate = vi.hoisted(() => vi.fn());
const mockUserUpdateMany = vi.hoisted(() => vi.fn());
const mockGetAuthUser = vi.hoisted(() => vi.fn());
const mockHashPassword = vi.hoisted(() => vi.fn().mockResolvedValue("$2b$12$hashedpassword"));
const mockComparePassword = vi.hoisted(() => vi.fn());
const mockSendPasswordResetSms = vi.hoisted(() => vi.fn().mockResolvedValue(true));
const mockGetRefreshTokenFromCookie = vi.hoisted(() => vi.fn());
const mockClearRefreshTokenCookie = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockClearAccessTokenCookie = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: { findUnique: mockUserFindUnique, update: mockUserUpdate, updateMany: mockUserUpdateMany },
  },
}));
vi.mock("@/lib/auth", () => ({
  getAuthUser: mockGetAuthUser,
  hashPassword: mockHashPassword,
  comparePassword: mockComparePassword,
  getRefreshTokenFromCookie: mockGetRefreshTokenFromCookie,
  clearRefreshTokenCookie: mockClearRefreshTokenCookie,
  clearAccessTokenCookie: mockClearAccessTokenCookie,
}));
vi.mock("@/lib/sms", () => ({ sendPasswordResetSms: mockSendPasswordResetSms }));
vi.mock("@/lib/api-response", () => ({
  successResponse: (data: unknown, msg?: string, status = 200) =>
    new Response(JSON.stringify({ success: true, data, message: msg }), { status, headers: { "Content-Type": "application/json" } }),
  errorResponse: (msg: string) =>
    new Response(JSON.stringify({ success: false, error: msg }), { status: 400, headers: { "Content-Type": "application/json" } }),
  unauthorizedResponse: () =>
    new Response(JSON.stringify({ success: false, error: "Unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } }),
  validationErrorResponse: (msg: string) =>
    new Response(JSON.stringify({ success: false, error: msg }), { status: 422, headers: { "Content-Type": "application/json" } }),
}));
vi.mock("@/lib/validations", () => ({
  changePasswordSchema: {
    safeParse: (data: unknown) => {
      if (data && typeof data === "object" && "currentPassword" in (data as Record<string, unknown>) && "newPassword" in (data as Record<string, unknown>)) {
        return { success: true, data };
      }
      return { success: false, error: { issues: [{ message: "Validation failed" }] } };
    },
  },
}));

import { POST as forgotPassword } from "@/app/api/auth/forgot-password/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";
import { POST as changePassword } from "@/app/api/auth/change-password/route";
import { POST as logout } from "@/app/api/auth/logout/route";

function createRequest(url: string, init?: RequestInit) {
  return new Request(url, init);
}

describe("Auth Extra API", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  describe("POST /api/auth/forgot-password", () => {
    it("sends reset SMS for valid phone", async () => {
      mockUserFindUnique.mockResolvedValueOnce({ id: 1, email: null });
      mockUserUpdate.mockResolvedValueOnce({ id: 1, resetToken: "123456" });
      mockSendPasswordResetSms.mockResolvedValueOnce(true);

      const res = await forgotPassword(
        createRequest("http://localhost:3000/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ phone: "01000000001" }),
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(mockUserUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: expect.objectContaining({ resetToken: expect.any(String), resetTokenExpires: expect.any(Date) }),
        }),
      );
      expect(mockSendPasswordResetSms).toHaveBeenCalledWith("01000000001", expect.any(String));
    });

    it("handles non-existent user gracefully", async () => {
      mockUserFindUnique.mockResolvedValueOnce(null);

      const res = await forgotPassword(
        createRequest("http://localhost:3000/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ phone: "01000000001" }),
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.message).toContain("If account exists");
      expect(mockUserUpdate).not.toHaveBeenCalled();
      expect(mockSendPasswordResetSms).not.toHaveBeenCalled();
    });

    it("validates phone is required", async () => {
      const res = await forgotPassword(
        createRequest("http://localhost:3000/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({}),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(422);
    });

    it("handles database errors", async () => {
      mockUserFindUnique.mockRejectedValueOnce(new Error("DB error"));

      const res = await forgotPassword(
        createRequest("http://localhost:3000/api/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ phone: "01000000001" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/auth/reset-password", () => {
    const validPayload = { phone: "01000000001", token: "123456", newPassword: "newpassword123" };
    const mockUserWithToken = {
      id: 1,
      phone: "01000000001",
      password: "$2b$12$oldhashed",
      resetToken: "123456",
      resetTokenExpires: new Date(Date.now() + 3600000),
    };

    it("resets password with valid token", async () => {
      mockUserFindUnique.mockResolvedValueOnce(mockUserWithToken);
      mockHashPassword.mockResolvedValueOnce("$2b$12$newhashed");
      mockUserUpdate.mockResolvedValueOnce({ id: 1 });

      const res = await resetPassword(
        createRequest("http://localhost:3000/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify(validPayload),
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(mockHashPassword).toHaveBeenCalledWith("newpassword123");
      expect(mockUserUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          data: expect.objectContaining({ password: "$2b$12$newhashed", refreshToken: null, resetToken: null }),
        }),
      );
    });

    it("rejects invalid token", async () => {
      mockUserFindUnique.mockResolvedValueOnce({
        ...mockUserWithToken,
        resetToken: "999999",
      });

      const res = await resetPassword(
        createRequest("http://localhost:3000/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify(validPayload),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("Invalid or expired");
    });

    it("rejects expired token", async () => {
      mockUserFindUnique.mockResolvedValueOnce({
        ...mockUserWithToken,
        resetTokenExpires: new Date(Date.now() - 3600000),
      });

      const res = await resetPassword(
        createRequest("http://localhost:3000/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify(validPayload),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("expired");
    });

    it("rejects non-existent user", async () => {
      mockUserFindUnique.mockResolvedValueOnce(null);

      const res = await resetPassword(
        createRequest("http://localhost:3000/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify(validPayload),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });

    it("validates required fields", async () => {
      const res = await resetPassword(
        createRequest("http://localhost:3000/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ phone: "01000000001" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(422);
    });

    it("validates password minimum length", async () => {
      const res = await resetPassword(
        createRequest("http://localhost:3000/api/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ phone: "01000000001", token: "123456", newPassword: "12" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(422);
    });
  });

  describe("POST /api/auth/change-password", () => {
    it("changes with valid old password", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockUserFindUnique.mockResolvedValueOnce({ password: "$2b$12$oldpassword" });
      mockComparePassword.mockResolvedValueOnce(true);
      mockHashPassword.mockResolvedValueOnce("$2b$12$newpassword");

      const res = await changePassword(
        createRequest("http://localhost:3000/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify({ currentPassword: "oldpass123", newPassword: "newpass123" }),
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(mockComparePassword).toHaveBeenCalledWith("oldpass123", "$2b$12$oldpassword");
      expect(mockUserUpdate).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: 1 }, data: { password: "$2b$12$newpassword" } }),
      );
    });

    it("rejects wrong old password", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockUserFindUnique.mockResolvedValueOnce({ password: "$2b$12$oldpassword" });
      mockComparePassword.mockResolvedValueOnce(false);

      const res = await changePassword(
        createRequest("http://localhost:3000/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify({ currentPassword: "wrongpass", newPassword: "newpass123" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
      const body = await res.json();
      expect(body.error).toContain("Current password is incorrect");
    });

    it("returns unauthorized without auth", async () => {
      mockGetAuthUser.mockResolvedValueOnce(null);

      const res = await changePassword(
        createRequest("http://localhost:3000/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify({ currentPassword: "oldpass123", newPassword: "newpass123" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(401);
    });

    it("validates required fields", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });

      const res = await changePassword(
        createRequest("http://localhost:3000/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify({ currentPassword: "oldpass123" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(422);
    });

    it("handles database errors", async () => {
      mockGetAuthUser.mockResolvedValueOnce({ id: 1 });
      mockUserFindUnique.mockRejectedValueOnce(new Error("DB error"));

      const res = await changePassword(
        createRequest("http://localhost:3000/api/auth/change-password", {
          method: "POST",
          body: JSON.stringify({ currentPassword: "oldpass123", newPassword: "newpass123" }),
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/auth/logout", () => {
    it("clears cookies and removes refresh token", async () => {
      mockGetRefreshTokenFromCookie.mockResolvedValueOnce("valid-refresh-token");
      mockUserUpdateMany.mockResolvedValueOnce({ count: 1 });

      const res = await logout(
        createRequest("http://localhost:3000/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }),
      );
      const body = await res.json();

      expect(res.status).toBe(200);
      expect(body.success).toBe(true);
      expect(mockUserUpdateMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { refreshToken: "valid-refresh-token" }, data: { refreshToken: null } }),
      );
      expect(mockClearRefreshTokenCookie).toHaveBeenCalled();
      expect(mockClearAccessTokenCookie).toHaveBeenCalled();
    });

    it("works without refresh token cookie", async () => {
      mockGetRefreshTokenFromCookie.mockResolvedValueOnce(null);

      const res = await logout(
        createRequest("http://localhost:3000/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(200);
      expect(mockUserUpdateMany).not.toHaveBeenCalled();
      expect(mockClearRefreshTokenCookie).toHaveBeenCalled();
      expect(mockClearAccessTokenCookie).toHaveBeenCalled();
    });

    it("handles database errors gracefully", async () => {
      mockGetRefreshTokenFromCookie.mockResolvedValueOnce("valid-refresh-token");
      mockUserUpdateMany.mockRejectedValueOnce(new Error("DB error"));

      const res = await logout(
        createRequest("http://localhost:3000/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        }),
      );

      expect(res.status).toBe(400);
    });
  });
});
