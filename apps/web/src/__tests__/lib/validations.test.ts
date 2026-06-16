import { describe, it, expect } from "vitest";
import {
  registerSchema,
  loginSchema,
  productSchema,
  categorySchema,
  checkoutSchema,
} from "@/lib/validations";

describe("validation schemas", () => {
  describe("registerSchema", () => {
    it("accepts valid registration data", () => {
      const result = registerSchema.safeParse({
        name: "Ahmed",
        phone: "0501234567",
        password: "123456",
      });
      expect(result.success).toBe(true);
    });

    it("rejects short name", () => {
      const result = registerSchema.safeParse({
        name: "A",
        phone: "0501234567",
        password: "123456",
      });
      expect(result.success).toBe(false);
    });

    it("rejects short password", () => {
      const result = registerSchema.safeParse({
        name: "Ahmed",
        phone: "0501234567",
        password: "123",
      });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0].path).toContain("password");
    });

    it("rejects empty phone", () => {
      const result = registerSchema.safeParse({
        name: "Ahmed",
        phone: "",
        password: "123456",
      });
      expect(result.success).toBe(false);
    });

    it("accepts optional email", () => {
      const result = registerSchema.safeParse({
        name: "Ahmed",
        phone: "0501234567",
        password: "123456",
        email: "ahmed@test.com",
      });
      expect(result.success).toBe(true);
      expect(result.data!.email).toBe("ahmed@test.com");
    });
  });

  describe("loginSchema", () => {
    it("accepts valid login data", () => {
      const result = loginSchema.safeParse({ phone: "0501234567", password: "123456" });
      expect(result.success).toBe(true);
    });

    it("rejects empty phone", () => {
      const result = loginSchema.safeParse({ phone: "", password: "123456" });
      expect(result.success).toBe(false);
    });

    it("rejects empty password", () => {
      const result = loginSchema.safeParse({ phone: "0501234567", password: "" });
      expect(result.success).toBe(false);
    });
  });

  describe("productSchema", () => {
    it("accepts valid product data", () => {
      const result = productSchema.safeParse({
        name: "Milk",
        price: 5.99,
        categoryId: 1,
        stock: 100,
      });
      expect(result.success).toBe(true);
    });

    it("rejects negative price", () => {
      const result = productSchema.safeParse({
        name: "Milk",
        price: -1,
        categoryId: 1,
        stock: 100,
      });
      expect(result.success).toBe(false);
    });

    it("rejects negative stock", () => {
      const result = productSchema.safeParse({
        name: "Milk",
        price: 5.99,
        categoryId: 1,
        stock: -10,
      });
      expect(result.success).toBe(false);
    });
  });

  describe("categorySchema", () => {
    it("accepts valid category", () => {
      const result = categorySchema.safeParse({
        name: "Dairy",
        slug: "dairy",
      });
      expect(result.success).toBe(true);
    });

    it("rejects empty name", () => {
      const result = categorySchema.safeParse({ name: "", slug: "dairy" });
      expect(result.success).toBe(false);
    });
  });

  describe("checkoutSchema", () => {
    it("accepts valid checkout data", () => {
      const result = checkoutSchema.safeParse({
        addressId: 1,
        paymentMethod: "CASH_ON_DELIVERY",
      });
      expect(result.success).toBe(true);
    });

    it("rejects invalid payment method", () => {
      const result = checkoutSchema.safeParse({
        addressId: 1,
        paymentMethod: "BITCOIN",
      });
      expect(result.success).toBe(false);
    });

    it("accepts optional fields", () => {
      const result = checkoutSchema.safeParse({
        addressId: 1,
        paymentMethod: "CARD",
        customerNote: "Ring doorbell",
        couponCode: "SAVE10",
      });
      expect(result.success).toBe(true);
    });
  });
});
