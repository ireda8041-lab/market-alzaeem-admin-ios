"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authFetch, getAccessToken } from "@/lib/auth-client";
import { UserHeader, UserFooter } from "@/components/user/layout";
import DeliveryZoneSelector from "@/components/shared/DeliveryZoneSelector";

const fmt = (n: number) => n.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CartPage() {
  const router = useRouter();
  const [cart, setCart] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [couponCode, setCouponCode] = useState("");
  const [couponMsg, setCouponMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [updating, setUpdating] = useState<number | null>(null);
  const [selectedZoneId, setSelectedZoneId] = useState<number | null>(null);
  const [selectedDeliveryFee, setSelectedDeliveryFee] = useState(0);

  const loadCart = useCallback(async () => {
    const token = getAccessToken();
    if (!token) { router.push("/login?redirect=/cart"); return; }
    setLoading(true);
    const res = await authFetch("/api/cart");
    const data = await res.json();
    if (data.success) setCart(data.data);
    setLoading(false);
  }, [router]);

  useEffect(() => { loadCart(); }, [loadCart]);

  async function updateQty(itemId: number, qty: number) {
    if (qty < 1) return;
    setUpdating(itemId);
    const res = await authFetch(`/api/cart/items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify({ quantity: qty }),
    });
    const data = await res.json();
    if (data.success) setCart(data.data);
    setUpdating(null);
  }

  async function removeItem(itemId: number) {
    const res = await authFetch(`/api/cart/items/${itemId}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) setCart(data.data);
  }

  async function clearCart() {
    const res = await authFetch("/api/cart", { method: "DELETE" });
    const data = await res.json();
    if (data.success) setCart(null);
  }

  async function applyCoupon() {
    if (!couponCode.trim()) return;
    setCouponMsg(null);
    const res = await authFetch("/api/cart/validate-coupon", {
      method: "POST",
      body: JSON.stringify({ code: couponCode }),
    });
    const data = await res.json();
    if (data.success) {
      setCouponMsg({ type: "success", text: data.message || "تم تطبيق الكود" });
      loadCart();
    } else {
      setCouponMsg({ type: "error", text: data.message || "كود مش صحيح" });
    }
  }

  if (loading) return (
    <div className="min-h-screen bg-gray-50 flex flex-col" dir="rtl">
      <UserHeader />
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-400">جاري تحميل السلة...</p>
        </div>
      </div>
      <UserFooter />
    </div>
  );

  const items = cart?.items || [];
  const subtotal = cart?.subtotal || 0;
  const discount = cart?.discount || 0;
  const deliveryFee = selectedZoneId ? selectedDeliveryFee : (cart?.deliveryFee || 0);
  const total = subtotal - discount + deliveryFee;
  const itemCount = cart?.itemCount || 0;

  if (!cart || itemCount === 0) return (
    <div className="min-h-screen bg-gray-50 flex flex-col" dir="rtl">
      <UserHeader />
      <div className="flex-1 flex flex-col items-center justify-center px-4">
        <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mb-6">
          <span className="material-symbols-outlined text-emerald-400" style={{ fontSize: "3rem", fontVariationSettings: "'FILL' 0" }}>shopping_cart</span>
        </div>
        <h2 className="text-2xl font-bold text-gray-700 mb-2">السلة فاضية</h2>
        <p className="text-gray-400 mb-6">ضيف منتجات وابدأ التسوق</p>
        <Link href="/products" className="px-8 py-3.5 bg-emerald-600 text-white rounded-xl font-bold text-lg hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200">
          تصفح المنتجات
        </Link>
      </div>
      <UserFooter />
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" dir="rtl">
      <UserHeader />

      <div className="flex-1 max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">السلة ({itemCount})</h1>
          <button onClick={clearCart} className="text-sm text-red-500 hover:text-red-700 font-medium">مسح الكل</button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item: any) => (
              <div key={item.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex gap-4 group hover:shadow-md transition-shadow">
                <div className="w-20 h-20 bg-gray-50 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0">
                  {item.product?.imageUrl ? (
                    <img src={item.product.imageUrl} alt={item.product.name} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <span className="material-symbols-outlined text-gray-300" style={{ fontSize: "2rem" }}>inventory_2</span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-800 truncate">{item.product?.name || `منتج #${item.productId}`}</h3>
                  <p className="text-sm text-gray-400 mt-1">{fmt(item.product?.price || item.price)} ج.م / قطعة</p>
                  <div className="flex items-center gap-3 mt-3">
                    <div className="flex items-center border border-gray-200 rounded-lg">
                      <button onClick={() => updateQty(item.id, item.quantity - 1)} disabled={item.quantity <= 1 || updating === item.id}
                        className="w-9 h-9 flex items-center justify-center text-gray-500 hover:bg-gray-50 rounded-r-lg transition-colors disabled:opacity-30">
                        <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>remove</span>
                      </button>
                      <span className="w-10 text-center font-bold text-gray-800">{item.quantity}</span>
                      <button onClick={() => updateQty(item.id, item.quantity + 1)} disabled={updating === item.id}
                        className="w-9 h-9 flex items-center justify-center text-gray-500 hover:bg-gray-50 rounded-l-lg transition-colors disabled:opacity-30">
                        <span className="material-symbols-outlined" style={{ fontSize: "1rem" }}>add</span>
                      </button>
                    </div>
                    <span className="font-bold text-emerald-600 text-lg">{fmt(item.total)} ج.م</span>
                  </div>
                </div>
                <button onClick={() => removeItem(item.id)}
                  className="p-2 text-gray-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors self-start opacity-0 group-hover:opacity-100">
                  <span className="material-symbols-outlined" style={{ fontSize: "1.25rem" }}>delete</span>
                </button>
              </div>
            ))}
          </div>

          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
              <h2 className="text-lg font-bold text-gray-800 mb-4">ملخص الطلب</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">المجموع الفرعي</span><span className="font-medium">{fmt(subtotal)} ج.م</span></div>
                {discount > 0 && <div className="flex justify-between text-emerald-600"><span>الخصم</span><span>-{fmt(discount)} ج.م</span></div>}
                <div className="flex justify-between"><span className="text-gray-500">رسوم التوصيل</span><span>{deliveryFee > 0 ? `${fmt(deliveryFee)} ج.م` : "مجاناً"}</span></div>
                <hr className="border-gray-100" />
                <div className="flex justify-between text-lg font-bold"><span>الإجمالي</span><span className="text-emerald-700">{fmt(total)} ج.م</span></div>
              </div>

              <div className="mt-4 border-t border-gray-100 pt-4">
                <DeliveryZoneSelector
                  subtotal={subtotal}
                  currentDeliveryFee={deliveryFee}
                  onZoneSelect={(zoneId, fee) => {
                    setSelectedZoneId(zoneId);
                    setSelectedDeliveryFee(fee);
                  }}
                />
              </div>

              <div className="mt-4">
                <div className="flex gap-2">
                  <input placeholder="كود خصم" value={couponCode} onChange={(e) => setCouponCode(e.target.value)}
                    className="flex-1 px-3 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100" />
                  <button onClick={applyCoupon} className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200">تطبيق</button>
                </div>
                {couponMsg && <p className={`text-xs mt-2 ${couponMsg.type === "success" ? "text-emerald-600" : "text-red-500"}`}>{couponMsg.text}</p>}
              </div>

              <Link href="/checkout" className="block mt-6 py-3.5 bg-emerald-600 text-white rounded-xl font-bold text-lg text-center hover:bg-emerald-700 transition-colors shadow-lg shadow-emerald-200">
                إتمام الشراء • {fmt(total)} ج.م
              </Link>
              <Link href="/products" className="block mt-3 text-center text-sm text-gray-500 hover:text-emerald-600">
                استمرار التسوق
              </Link>
            </div>
          </div>
        </div>
      </div>
      <UserFooter />
    </div>
  );
}