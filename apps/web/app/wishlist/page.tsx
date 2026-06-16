"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authFetch, getAccessToken } from "@/lib/auth-client";
import { UserHeader, UserFooter } from "@/components/user/layout";

const fmt = (n: number) => n.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function WishlistPage() {
  const router = useRouter();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const loadWishlist = useCallback(async () => {
    const token = getAccessToken();
    if (!token) { router.push("/login?redirect=/wishlist"); return; }
    setLoading(true);
    const res = await authFetch("/api/wishlist");
    const data = await res.json();
    if (data.success) setItems(data.data.wishlist);
    setLoading(false);
  }, [router]);

  useEffect(() => { loadWishlist(); }, [loadWishlist]);

  async function removeItem(productId: number) {
    const res = await authFetch("/api/wishlist", { method: "DELETE", body: JSON.stringify({ productId }) });
    const data = await res.json();
    if (data.success) setItems(prev => prev.filter(i => i.productId !== productId));
  }

  async function addToCart(productId: number) {
    const res = await authFetch("/api/cart/items", { method: "POST", body: JSON.stringify({ productId, quantity: 1 }) });
    const data = await res.json();
    if (data.success) {
      await removeItem(productId);
      router.push("/cart");
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex flex-col" dir="rtl">
      <UserHeader />
      <div className="flex-1 flex items-center justify-center">
        <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
      <UserFooter />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" dir="rtl">
      <UserHeader />

      <div className="flex-1 max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">المفضلة ({items.length})</h1>

        {items.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <span className="material-symbols-outlined text-emerald-400" style={{ fontSize: "3rem", fontVariationSettings: "'FILL' 0" }}>favorite</span>
            </div>
            <h2 className="text-xl font-bold text-gray-700 mb-2">المفضلة فاضية</h2>
            <p className="text-gray-400 mb-6">ضيف منتجات للمفضلة وعاودها في أي وقت</p>
            <Link href="/products" className="px-8 py-3.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200">تصفح المنتجات</Link>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item: any) => {
              const p = item.product;
              if (!p || !p.isActive) return null;
              const inStock = p.stock > 0;
              return (
                <div key={item.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow group overflow-hidden">
                  <Link href={`/products/${p.slug || p.id}`} className="block">
                    <div className="aspect-square bg-gray-50 flex items-center justify-center overflow-hidden">
                      {p.imageUrl ? (
                        <img src={p.imageUrl} alt={p.name} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <span className="material-symbols-outlined text-gray-300" style={{ fontSize: "3rem" }}>inventory_2</span>
                      )}
                    </div>
                  </Link>
                  <div className="p-4">
                    <h3 className="font-semibold text-gray-800 truncate">{p.name}</h3>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-lg font-bold text-emerald-600">{fmt(p.price)} ج.م</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${inStock ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"}`}>
                        {inStock ? "متوفر" : "غير متوفر"}
                      </span>
                    </div>
                    <div className="flex gap-2 mt-3">
                      {inStock && (
                        <button onClick={() => addToCart(p.id)} className="flex-1 py-2.5 bg-emerald-600 text-white rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors">
                          أضف للسلة
                        </button>
                      )}
                      <button onClick={() => removeItem(p.id)} className="py-2.5 px-4 bg-white border border-gray-200 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 hover:border-red-200 transition-colors">
                        إزالة
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <UserFooter />
    </div>
  );
}