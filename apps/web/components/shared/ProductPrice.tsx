"use client";

import { useEffect, useState } from "react";
import { getStoredUser } from "@/lib/auth-client";

interface ProductPriceProps {
  price: number;
  wholesalePrice?: number | null;
  showBadge?: boolean;
  size?: "sm" | "md" | "lg";
}

function formatPrice(amount: number) {
  return amount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const sizeClasses = {
  sm: { price: "text-sm", strikethrough: "text-xs", badge: "text-xs px-2 py-0.5" },
  md: { price: "text-lg", strikethrough: "text-sm", badge: "text-sm px-2 py-0.5" },
  lg: { price: "text-3xl", strikethrough: "text-lg", badge: "text-sm px-3 py-1" },
};

export default function ProductPrice({ price, wholesalePrice, showBadge = true, size = "md" }: ProductPriceProps) {
  const [isB2B, setIsB2B] = useState(false);

  useEffect(() => {
    try {
      const user = getStoredUser<{ customerType?: string; isApprovedB2B?: boolean }>();
      setIsB2B(user?.customerType === "B2B" && user?.isApprovedB2B === true);
    } catch {
      setIsB2B(false);
    }
  }, []);

  const hasWholesale = wholesalePrice != null && wholesalePrice > 0 && wholesalePrice < price;
  const displayPrice = isB2B && hasWholesale ? wholesalePrice! : price;
  const showOriginal = isB2B && hasWholesale;

  const s = sizeClasses[size];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={`${s.price} font-bold text-emerald-600`}>
        {formatPrice(displayPrice)} ج.م
      </span>
      {showOriginal && (
        <span className={`${s.strikethrough} text-gray-400 line-through`}>
          {formatPrice(price)} ج.م
        </span>
      )}
      {!isB2B && hasWholesale && showBadge && (
        <span className={`${s.badge} bg-amber-50 text-amber-700 rounded-lg font-medium border border-amber-100`}>
          يبدأ من {formatPrice(wholesalePrice!)} ج.م للجملة
        </span>
      )}
    </div>
  );
}
