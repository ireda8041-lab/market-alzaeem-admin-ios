"use client";

import { useState } from "react";
import Link from "next/link";
import ProductPrice from "@/components/shared/ProductPrice";
import AddToCartButton from "@/components/shared/AddToCartButton";
import { getAccessToken } from "@/lib/auth-client";
import { analytics } from "@/lib/analytics";

interface ProductCardProps {
  id: number;
  name: string;
  slug: string;
  price: number;
  wholesalePrice: number | null;
  discountedPrice: number | null;
  imageUrl: string | null;
  stock: number;
  isFeatured: boolean;
  shortDescription: string | null;
  categoryName: string | null;
  initialWishlisted?: boolean;
}

export default function ProductCardWithWishlist(product: ProductCardProps) {
  const [wishlisted, setWishlisted] = useState(product.initialWishlisted || false);

  async function toggleWishlist(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const token = getAccessToken();
    if (!token) return;
    try {
      if (wishlisted) {
        await fetch("/api/wishlist", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: product.id }) });
        setWishlisted(false);
      } else {
        await fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: product.id }) });
        analytics.addToWishlist(String(product.id));
        setWishlisted(true);
      }
    } catch {}
  }

  return (
    <div className="group bg-white rounded-2xl overflow-hidden border border-gray-100 hover:shadow-lg hover:border-emerald-200 transition-all duration-300 relative">
      <button onClick={toggleWishlist} className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition-colors shadow-sm" aria-label={wishlisted ? "إزالة من المفضلة" : "إضافة للمفضلة"}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill={wishlisted ? "#dc2626" : "none"} stroke={wishlisted ? "#dc2626" : "#9ca3af"} strokeWidth="2">
          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>
        </svg>
      </button>
      <Link href={`/products/${product.slug}`} className="block">
        <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-50 flex items-center justify-center overflow-hidden">
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" loading="lazy" />
          ) : (
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1" className="text-gray-300"><path d="m21 16-3-1.73V9.27L21 7.5m0 8.5-3 1.73m3-1-8-4.6V7.5m0 0 8 4.6M12 7.5 4 3m0 0 8 4.5M4 3v9m0 0 8 4.5M4 12V7.5m0 4.5 8-4.5"/></svg>
          )}
          {product.isFeatured && (
            <span className="absolute top-3 left-3 px-2 py-0.5 bg-amber-400 text-white text-[10px] font-bold rounded-full">مميز</span>
          )}
        </div>
        <div className="p-4">
          {product.categoryName && <span className="text-[10px] text-gray-400 font-medium">{product.categoryName}</span>}
          <h3 className="font-semibold text-gray-800 mt-1 line-clamp-2 text-sm">{product.name}</h3>
          <div className="mt-3 flex items-center justify-between">
            <ProductPrice price={product.price} wholesalePrice={product.wholesalePrice} showBadge={false} size="md" />
            {product.stock <= 5 && product.stock > 0 && <span className="text-[10px] text-amber-600 font-medium bg-amber-50 px-2 py-0.5 rounded-full">مخزون محدود</span>}
            {product.stock === 0 && <span className="text-[10px] text-red-600 font-medium bg-red-50 px-2 py-0.5 rounded-full">غير متوفر</span>}
          </div>
        </div>
      </Link>
      {product.stock > 0 && (
        <div className="px-4 pb-4">
          <AddToCartButton productId={product.id} name={product.name} price={product.price} imageUrl={product.imageUrl} slug={product.slug}
            className="w-full py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100">
            أضف للسلة
          </AddToCartButton>
        </div>
      )}
    </div>
  );
}
