import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters").max(100),
  phone: z.string().min(7, "Invalid phone number").max(20),
  email: z.string().email("Invalid email").optional().nullable(),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  customerType: z.enum(["B2C", "B2B"]).optional(),
});

export const loginSchema = z.object({
  phone: z.string().min(1, "Phone is required"),
  password: z.string().min(1, "Password is required"),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export const fcmTokenSchema = z.object({
  token: z.string().min(1),
  deviceId: z.string().max(100).optional(),
  platform: z.string().max(20).optional(),
  appType: z.enum(["customer", "admin"]).optional(),
});

export const refreshSchema = z.object({
  refreshToken: z.string().optional(),
});

export const productSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  slug: z.string().min(1).max(200).optional(),
  sku: z.string().max(100).optional().nullable(),
  barcode: z.string().max(100).optional().nullable(),
  description: z.string().optional().nullable(),
  shortDescription: z.string().max(500).optional().nullable(),
  price: z.number().min(0, "Price must be non-negative"),
  wholesalePrice: z.number().min(0).optional().nullable(),
  costPrice: z.number().min(0).optional().nullable(),
  minStockAlert: z.number().int().min(0).default(5),
  isActive: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  imageUrl: z.string().optional().nullable(),
  categoryId: z.number().int().min(1, "Category is required"),
  baseUnit: z.enum(["PIECE", "KG", "GRAM", "LITER", "ML", "PACK", "BOX", "METER", "CM"]).default("PIECE"),
  weightGrams: z.number().int().min(0).optional().nullable(),
  images: z
    .array(
      z.object({
        url: z.string(),
        alt: z.string().max(200).optional(),
        isPrimary: z.boolean().default(false),
        sortOrder: z.number().int().default(0),
      })
    )
    .optional(),
});

export const categorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  slug: z.string().min(1).max(100).optional(),
  description: z.string().max(500).optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  seoTitle: z.string().max(200).optional().nullable(),
  seoDesc: z.string().max(500).optional().nullable(),
});

export const cartItemSchema = z.object({
  productId: z.number().int().min(1),
  quantity: z.number().int().min(1).default(1),
});

export const checkoutSchema = z.object({
  addressId: z.number().int().min(1, "Address is required"),
  paymentMethod: z.enum(["CASH_ON_DELIVERY", "CARD", "WALLET", "BANK_TRANSFER", "CREDIT"]),
  customerNote: z.string().max(1000).optional().nullable(),
  couponCode: z.string().max(50).optional().nullable(),
  branchId: z.number().int().optional().nullable(),
  deliveryZoneId: z.number().int().optional().nullable(),
});

export const addressSchema = z.object({
  title: z.string().max(100).optional().nullable(),
  fullAddress: z.string().min(1, "Address is required").max(500),
  city: z.string().max(100).optional().nullable(),
  area: z.string().max(100).optional().nullable(),
  postalCode: z.string().max(20).optional().nullable(),
  country: z.string().max(2).default("EG"),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  isDefault: z.boolean().default(false),
});

export const orderStatusSchema = z.object({
  status: z.enum([
    "PENDING",
    "ACCEPTED",
    "PREPARING",
    "READY",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "CANCELLED",
    "REJECTED",
    "RETURNED",
  ]),
  note: z.string().max(500).optional().nullable(),
});

export const couponSchema = z.object({
  code: z.string().min(1).max(50),
  description: z.string().max(500).optional().nullable(),
  discountType: z.enum(["PERCENTAGE", "FIXED"]),
  discountValue: z.number().min(0.01, "Discount must be positive"),
  maxDiscount: z.number().min(0).optional().nullable(),
  minOrderAmount: z.number().min(0).optional().nullable(),
  usageLimit: z.number().int().min(0).optional().nullable(),
  maxUsesPerUser: z.number().int().min(0).optional().nullable(),
  isActive: z.boolean().default(true),
  isFirstOrderOnly: z.boolean().default(false),
  isB2BOnly: z.boolean().default(false),
  productIds: z.array(z.number().int()).optional().default([]),
  categoryIds: z.array(z.number().int()).optional().default([]),
  expiresAt: z.string().datetime().optional().nullable(),
  startsAt: z.string().datetime().optional().nullable(),
});

export const branchSchema = z.object({
  name: z.string().min(1, "Name is required").max(200),
  phone: z.string().max(20).optional().nullable(),
  address: z.string().max(500).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  isActive: z.boolean().default(true),
});

export const b2bApplicationSchema = z.object({
  companyName: z.string().min(1, "Company name is required").max(200),
  commercialRegister: z.string().max(100).optional().nullable(),
  taxNumber: z.string().max(100).optional().nullable(),
  businessType: z.string().max(100).optional().nullable(),
});

export const b2bSettingsSchema = z.object({
  creditLimit: z.number().min(0).optional(),
  customDiscount: z.number().min(0).max(100).optional(),
  minOrderAmount: z.number().min(0).optional(),
  assignedSalesRepId: z.number().int().optional().nullable(),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email().optional().nullable(),
});

export const notificationSchema = z.object({
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(1000),
  type: z.enum(["ORDER_CREATED", "ORDER_STATUS_CHANGED", "PROMOTION", "SYSTEM", "LOW_STOCK", "WALLET_CREDIT", "REFERRAL_REWARD"]).default("SYSTEM"),
  userId: z.number().int().optional().nullable(),
  role: z.string().optional().nullable(),
  data: z.record(z.string(), z.unknown()).optional().nullable(),
});

export const settingSchema = z.object({
  key: z.string().min(1).max(100),
  value: z.record(z.string(), z.unknown()).or(z.string()).or(z.number()).or(z.boolean()),
  group: z.string().max(50).optional().nullable(),
});

export const vendorSchema = z.object({
  companyName: z.string().min(1, "Company name is required").max(200),
  contactName: z.string().min(1, "Contact name is required").max(200),
  phone: z.string().min(7, "Invalid phone number").max(20),
  email: z.string().email("Invalid email").optional().nullable(),
  commissionPct: z.number().min(0).max(100).default(0),
  isActive: z.boolean().default(true),
  branchId: z.number().int().optional().nullable(),
});

export const userCreateSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().min(7).max(20),
  email: z.string().email().optional().nullable(),
  password: z.string().min(6).max(100),
  role: z.enum([
    "SUPER_ADMIN",
    "ADMIN",
    "MANAGER",
    "BRANCH_MANAGER",
    "ACCOUNTANT",
    "INVENTORY_MANAGER",
    "DELIVERY_MANAGER",
    "DELIVERY_AGENT",
    "SALES_REP",
  ]),
  branchId: z.number().int().optional().nullable(),
});

export const deliveryZoneSchema = z.object({
  name: z.string().min(1).max(100),
  city: z.string().max(100).optional().nullable(),
  deliveryFee: z.number().min(0).default(0),
  minOrder: z.number().min(0).default(0),
  estimatedDays: z.number().int().min(0).optional().nullable(),
  isActive: z.boolean().default(true),
  areas: z.array(z.object({
    name: z.string().min(1).max(100),
    deliveryFee: z.number().min(0).default(0),
    minOrder: z.number().min(0).default(0),
    isActive: z.boolean().default(true),
  })).optional().default([]),
});

export const inventoryAdjustSchema = z.object({
  productId: z.number().int().min(1),
  branchId: z.number().int().min(1),
  quantity: z.number().int(),
  note: z.string().max(500).optional().nullable(),
});
