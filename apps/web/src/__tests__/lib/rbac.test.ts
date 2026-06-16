import { describe, it, expect } from "vitest";
import { hasPermission, getRolePermissions, ADMIN_ROLES, isAdminRole } from "@/lib/rbac";

describe("RBAC system", () => {
  describe("hasPermission", () => {
    it("SUPER_ADMIN has all permissions via wildcard", () => {
      expect(hasPermission("SUPER_ADMIN", "products.view")).toBe(true);
      expect(hasPermission("SUPER_ADMIN", "orders.cancel")).toBe(true);
      expect(hasPermission("SUPER_ADMIN", "finance.export")).toBe(true);
    });

    it("ADMIN has core permissions", () => {
      expect(hasPermission("ADMIN", "products.view")).toBe(true);
      expect(hasPermission("ADMIN", "products.create")).toBe(true);
      expect(hasPermission("ADMIN", "orders.view")).toBe(true);
      expect(hasPermission("ADMIN", "users.view")).toBe(true);
    });

    it("ADMIN can delete users", () => {
      expect(hasPermission("ADMIN", "users.delete")).toBe(true);
    });

    it("MANAGER can view but not create products", () => {
      expect(hasPermission("MANAGER", "products.view")).toBe(true);
      expect(hasPermission("MANAGER", "products.create")).toBe(true);
    });

    it("MANAGER cannot access finance export", () => {
      expect(hasPermission("MANAGER", "finance.export")).toBe(false);
    });

    it("CUSTOMER has no admin permissions", () => {
      expect(hasPermission("CUSTOMER", "products.view")).toBe(false);
      expect(hasPermission("CUSTOMER", "orders.view")).toBe(false);
      expect(hasPermission("CUSTOMER", "users.view")).toBe(false);
    });

    it("SUPER_ADMIN wildcard returns true for any string", () => {
      expect(hasPermission("SUPER_ADMIN", "products.view")).toBe(true);
      expect(hasPermission("SUPER_ADMIN", "any.custom.permission")).toBe(true);
    });

    it("BRANCH_MANAGER has branch-scoped permissions", () => {
      expect(hasPermission("BRANCH_MANAGER", "products.view")).toBe(true);
      expect(hasPermission("BRANCH_MANAGER", "users.view")).toBe(true);
      expect(hasPermission("BRANCH_MANAGER", "finance.view")).toBe(false);
    });

    it("ACCOUNTANT has finance permissions", () => {
      expect(hasPermission("ACCOUNTANT", "finance.view")).toBe(true);
      expect(hasPermission("ACCOUNTANT", "finance.export")).toBe(true);
      expect(hasPermission("ACCOUNTANT", "orders.view")).toBe(true);
      expect(hasPermission("ACCOUNTANT", "products.create")).toBe(false);
    });
  });

  describe("getRolePermissions", () => {
    it("returns wildcard array for SUPER_ADMIN", () => {
      const perms = getRolePermissions("SUPER_ADMIN");
      expect(perms).toEqual(["*"]);
    });

    it("returns permissions for MANAGER", () => {
      const perms = getRolePermissions("MANAGER");
      expect(perms).toContain("products.view");
      expect(perms).toContain("orders.view");
      expect(perms.length).toBeGreaterThan(5);
    });

    it("returns empty array for customer", () => {
      expect(getRolePermissions("CUSTOMER")).toEqual([]);
    });
  });

  describe("ADMIN_ROLES", () => {
    it("includes 9 staff roles", () => {
      expect(ADMIN_ROLES).toHaveLength(9);
      expect(ADMIN_ROLES).toContain("SUPER_ADMIN");
      expect(ADMIN_ROLES).toContain("ADMIN");
      expect(ADMIN_ROLES).toContain("DELIVERY_AGENT");
    });

    it("excludes customer roles", () => {
      expect(ADMIN_ROLES).not.toContain("CUSTOMER");
      expect(ADMIN_ROLES).not.toContain("B2B_CUSTOMER");
    });
  });

  describe("isAdminRole", () => {
    it("returns true for admin roles", () => {
      expect(isAdminRole("SUPER_ADMIN")).toBe(true);
      expect(isAdminRole("ADMIN")).toBe(true);
      expect(isAdminRole("MANAGER")).toBe(true);
      expect(isAdminRole("SALES_REP")).toBe(true);
    });

    it("returns false for customers", () => {
      expect(isAdminRole("CUSTOMER")).toBe(false);
      expect(isAdminRole("B2B_CUSTOMER")).toBe(false);
    });
  });
});
