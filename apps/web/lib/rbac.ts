import { Role } from "@prisma/client";

const DEFAULT_PERMISSIONS: Record<Role, string[]> = {
  SUPER_ADMIN: ["*"],
  ADMIN: [
    "products.view", "products.create", "products.update", "products.delete", "products.toggle_availability",
    "orders.view", "orders.update_status", "orders.cancel", "orders.assign_delivery",
    "users.view", "users.create", "users.update", "users.delete",
    "finance.view", "finance.export",
    "inventory.view", "inventory.adjust", "inventory.transfer",
    "branches.view", "branches.create", "branches.update",
    "coupons.create", "coupons.update", "coupons.delete",
    "settings.update",
    "b2b.view", "b2b.approve",
    "notifications.send",
    "categories.view", "categories.create", "categories.update", "categories.delete",
    "vendors.view", "vendors.create", "vendors.update",
  ],
  MANAGER: [
    "products.view", "products.create", "products.update", "products.toggle_availability",
    "orders.view", "orders.update_status", "orders.cancel",
    "users.view",
    "finance.view",
    "inventory.view", "inventory.adjust",
    "branches.view",
    "coupons.view", "coupons.create", "coupons.update",
    "categories.view", "categories.create", "categories.update",
  ],
  BRANCH_MANAGER: [
    "products.view", "products.toggle_availability",
    "orders.view", "orders.update_status",
    "users.view",
    "inventory.view", "inventory.adjust",
    "branches.view",
  ],
  ACCOUNTANT: [
    "finance.view", "finance.export",
    "orders.view",
    "inventory.view",
  ],
  INVENTORY_MANAGER: [
    "products.view", "products.toggle_availability",
    "inventory.view", "inventory.adjust", "inventory.transfer",
  ],
  DELIVERY_MANAGER: [
    "orders.view", "orders.update_status", "orders.assign_delivery",
    "users.view",
  ],
  DELIVERY_AGENT: [
    "orders.view", "orders.update_status",
  ],
  SALES_REP: [
    "products.view",
    "orders.view",
    "users.view",
    "b2b.view",
  ],
  CUSTOMER: [],
  B2B_CUSTOMER: [],
};

export function hasPermission(role: Role, permission: string): boolean {
  const permissions = DEFAULT_PERMISSIONS[role];
  if (!permissions) return false;
  if (permissions.includes("*")) return true;
  return permissions.includes(permission);
}

export function getRolePermissions(role: Role): string[] {
  return DEFAULT_PERMISSIONS[role] || [];
}

export const ADMIN_ROLES: Role[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "BRANCH_MANAGER",
  "ACCOUNTANT",
  "INVENTORY_MANAGER",
  "DELIVERY_MANAGER",
  "DELIVERY_AGENT",
  "SALES_REP",
];

export const ORDER_ACTION_ROLES: Role[] = [
  "SUPER_ADMIN",
  "ADMIN",
  "MANAGER",
  "BRANCH_MANAGER",
  "DELIVERY_MANAGER",
  "DELIVERY_AGENT",
];

export function isAdminRole(role: Role): boolean {
  return ADMIN_ROLES.includes(role);
}
