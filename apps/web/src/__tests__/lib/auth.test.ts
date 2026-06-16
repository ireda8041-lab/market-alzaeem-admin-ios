import { describe, it, expect } from "vitest";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashPassword,
  comparePassword,
  generateOrderNumber,
} from "@/lib/auth";

describe("auth utilities", () => {
  describe("JWT tokens", () => {
    const payload = { userId: 1, role: "SUPER_ADMIN", branchId: null };

    it("generates and verifies access token", () => {
      const token = generateAccessToken(payload);
      expect(typeof token).toBe("string");
      expect(token.split(".")).toHaveLength(3);

      const decoded = verifyAccessToken(token);
      expect(decoded.userId).toBe(1);
      expect(decoded.role).toBe("SUPER_ADMIN");
      expect(decoded.branchId).toBeNull();
    });

    it("generates and verifies refresh token", () => {
      const token = generateRefreshToken(payload);
      const decoded = verifyRefreshToken(token);
      expect(decoded.userId).toBe(1);
      expect(decoded.role).toBe("SUPER_ADMIN");
    });

    it("rejects invalid access token", () => {
      expect(() => verifyAccessToken("invalid.token.here")).toThrow();
    });

    it("rejects expired access token", () => {
      const expiredPayload = { ...payload, exp: Math.floor(Date.now() / 1000) - 3600 };
      const jwt = require("jsonwebtoken");
      const token = jwt.sign(expiredPayload, process.env.JWT_ACCESS_SECRET || "dev_access_secret");
      expect(() => verifyAccessToken(token)).toThrow();
    });

    it("refresh token cannot verify access token", () => {
      const token = generateRefreshToken(payload);
      expect(() => verifyAccessToken(token)).toThrow();
    });
  });

  describe("password hashing", () => {
    it("hashes and compares passwords correctly", async () => {
      const original = "mySecurePassword123";
      const hash = await hashPassword(original);

      expect(hash).not.toBe(original);
      expect(hash).toContain("$2");

      const matches = await comparePassword(original, hash);
      expect(matches).toBe(true);

      const wrongMatch = await comparePassword("wrongPassword", hash);
      expect(wrongMatch).toBe(false);
    });

    it("generates different hashes for same password", async () => {
      const hash1 = await hashPassword("password123");
      const hash2 = await hashPassword("password123");
      expect(hash1).not.toBe(hash2);
    });
  });

  describe("generateOrderNumber", () => {
    it("generates order numbers in correct format", () => {
      const orderNum = generateOrderNumber();
      expect(orderNum).toMatch(/^ORD-\d{8}-\d{4}$/);
    });

    it("generates mostly unique order numbers", () => {
      const nums = new Set(Array.from({ length: 100 }, () => generateOrderNumber()));
      expect(nums.size).toBeGreaterThan(90);
    });
  });
});
