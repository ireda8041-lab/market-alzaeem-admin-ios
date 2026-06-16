import { prisma } from "@/lib/prisma";
import { decimalToNumber, roundDecimal } from "@/lib/decimal";

export interface CouponValidationInput {
  code: string;
  userId: number;
  orderTotal: number;
  productIds: number[];
  categoryIds: number[];
  isFirstOrder: boolean;
  isB2B: boolean;
}

export interface CouponValidationResult {
  valid: boolean;
  discount: number;
  finalTotal: number;
  coupon: {
    id: number;
    code: string;
    discountType: "PERCENTAGE" | "FIXED";
    discountValue: number;
    description: string | null;
  } | null;
  error?: string;
}

export async function validateAndApplyCoupon(input: CouponValidationInput): Promise<CouponValidationResult> {
  const { code, userId, orderTotal, productIds, categoryIds, isFirstOrder, isB2B } = input;

  const coupon = await prisma.coupon.findUnique({
    where: { code: code.trim().toUpperCase() },
    include: {
      products: { select: { productId: true } },
      categories: { select: { categoryId: true } },
    },
  });
  if (!coupon) return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "الكود غير صحيح" };

  const now = new Date();
  const discountValue = decimalToNumber(coupon.discountValue);
  const maxDiscount = coupon.maxDiscount ? decimalToNumber(coupon.maxDiscount) : null;
  const minOrderAmount = coupon.minOrderAmount ? decimalToNumber(coupon.minOrderAmount) : null;

  if (!coupon.isActive) return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "هذا الكود غير نشط" };

  if (coupon.expiresAt && now > coupon.expiresAt) {
    return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "انتهت صلاحية الكود" };
  }

  if (coupon.startsAt && now < coupon.startsAt) {
    return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "هذا الكود غير متاح بعد" };
  }

  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "تم استخدام الكود لأقصى عدد مرات مسموح به" };
  }

  if (coupon.maxUsesPerUser) {
    const userUsage = await prisma.order.count({ where: { userId, couponId: coupon.id } });
    if (userUsage >= coupon.maxUsesPerUser) {
      return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "لقد استخدمت هذا الكود من قبل" };
    }
  }

  if (coupon.isFirstOrderOnly && !isFirstOrder) {
    return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "هذا الكود مخصص للطلبات الأولى فقط" };
  }

  if (coupon.isB2BOnly && !isB2B) {
    return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "هذا الكود مخصص لعملاء الجملة فقط" };
  }

  if (minOrderAmount && orderTotal < minOrderAmount) {
    return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: `الحد الأدنى للطلب ${minOrderAmount} ج.م` };
  }

  const applicableProductIds = coupon.products.map((p) => p.productId);
  const applicableCategoryIds = coupon.categories.map((c) => c.categoryId);

  if (applicableProductIds.length > 0 || applicableCategoryIds.length > 0) {
    const hasApplicable = productIds.some((pid) => applicableProductIds.includes(pid)) ||
      categoryIds.some((cid) => applicableCategoryIds.includes(cid));
    if (!hasApplicable) {
      return { valid: false, discount: 0, finalTotal: orderTotal, coupon: null, error: "هذا الكود لا ينطبق على المنتجات المحددة" };
    }
  }

  let discount = 0;
  if (coupon.discountType === "PERCENTAGE") {
    discount = (orderTotal * discountValue) / 100;
    if (maxDiscount && discount > maxDiscount) {
      discount = maxDiscount;
    }
  } else {
    discount = Math.min(discountValue, orderTotal);
  }

  discount = roundDecimal(discount);
  const finalTotal = roundDecimal(Math.max(0, orderTotal - discount));

  return {
    valid: true,
    discount,
    finalTotal,
    coupon: {
      id: coupon.id,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue,
      description: coupon.description,
    },
  };
}
