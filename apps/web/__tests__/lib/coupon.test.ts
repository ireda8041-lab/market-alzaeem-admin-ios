// @vitest-environment node
import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    coupon: {
      findUnique: vi.fn(),
    },
    order: {
      count: vi.fn(),
    },
  },
}));

import { validateAndApplyCoupon } from "@/lib/coupon";
import { prisma } from "@/lib/prisma";

const mockCoupon = {
  id: 1,
  code: "SAVE10",
  description: "10% off",
  discountType: "PERCENTAGE" as const,
  discountValue: 10,
  maxDiscount: 50,
  minOrderAmount: 100,
  usageLimit: 100,
  maxUsesPerUser: 1,
  usedCount: 5,
  isActive: true,
  isFirstOrderOnly: false,
  isB2BOnly: false,
  applicableProducts: [],
  applicableCategories: [],
  excludedProducts: [],
  excludedCategories: [],
  startsAt: null,
  expiresAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe("Coupon Validation", () => {
  it("validates a valid coupon", async () => {
    (prisma.coupon.findUnique as any).mockResolvedValue(mockCoupon);
    (prisma.order.count as any).mockResolvedValue(0);

    const result = await validateAndApplyCoupon({
      code: "SAVE10",
      userId: 1,
      orderTotal: 500,
      productIds: [1, 2],
      categoryIds: [1],
      isFirstOrder: false,
      isB2B: false,
    });

    expect(result.valid).toBe(true);
    expect(result.discount).toBe(50); // 500 * 10% = 50, but maxDiscount is 50
    expect(result.finalTotal).toBe(450);
  });

  it("rejects expired coupon", async () => {
    (prisma.coupon.findUnique as any).mockResolvedValue({
      ...mockCoupon,
      expiresAt: new Date("2020-01-01"),
    });

    const result = await validateAndApplyCoupon({
      code: "EXPIRED", userId: 1, orderTotal: 500,
      productIds: [], categoryIds: [],
      isFirstOrder: false, isB2B: false,
    });

    expect(result.valid).toBe(false);
    expect(result.error).toBe("انتهت صلاحية الكود");
  });

  it("rejects below minimum order", async () => {
    (prisma.coupon.findUnique as any).mockResolvedValue(mockCoupon);

    const result = await validateAndApplyCoupon({
      code: "SAVE10", userId: 1, orderTotal: 50,
      productIds: [], categoryIds: [],
      isFirstOrder: false, isB2B: false,
    });

    expect(result.valid).toBe(false);
    expect(result.error).toContain("الحد الأدنى");
  });

  it("ensures first-order-only coupon works only for first order", async () => {
    (prisma.coupon.findUnique as any).mockResolvedValue({
      ...mockCoupon,
      isFirstOrderOnly: true,
    });

    const result = await validateAndApplyCoupon({
      code: "WELCOME", userId: 1, orderTotal: 500,
      productIds: [], categoryIds: [],
      isFirstOrder: false, isB2B: false,
    });

    expect(result.valid).toBe(false);
    expect(result.error).toBe("هذا الكود مخصص للطلبات الأولى فقط");
  });

  it("calculates fixed discount correctly", async () => {
    (prisma.coupon.findUnique as any).mockResolvedValue({
      ...mockCoupon,
      discountType: "FIXED",
      discountValue: 75,
      maxDiscount: null,
    });

    const result = await validateAndApplyCoupon({
      code: "FLAT75", userId: 1, orderTotal: 500,
      productIds: [], categoryIds: [],
      isFirstOrder: false, isB2B: false,
    });

    expect(result.valid).toBe(true);
    expect(result.discount).toBe(75);
    expect(result.finalTotal).toBe(425);
  });

  it("does not exceed max discount", async () => {
    (prisma.coupon.findUnique as any).mockResolvedValue(mockCoupon);

    const result = await validateAndApplyCoupon({
      code: "SAVE10", userId: 1, orderTotal: 1000,
      productIds: [], categoryIds: [],
      isFirstOrder: false, isB2B: false,
    });

    expect(result.valid).toBe(true);
    expect(result.discount).toBe(50); // capped at maxDiscount 50
    expect(result.finalTotal).toBe(950);
  });
});