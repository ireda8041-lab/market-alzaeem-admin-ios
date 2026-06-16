"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { authFetch, getAccessToken } from "@/lib/auth-client";
import { ShoppingCartIcon, MapPinIcon, CheckIcon, CreditCardIcon, TruckIcon } from "@/components/ui/icons";
import { analytics } from "@/lib/analytics";

export default function CheckoutPage() {
  const router = useRouter();
  const [cart, setCart] = useState<any>(null);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [couponCode, setCouponCode] = useState("");
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");
  const [addressId, setAddressId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState("CASH_ON_DELIVERY");
  const [customerNote, setCustomerNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({ title: "", fullAddress: "", city: "", area: "" });

  const loadData = useCallback(async () => {
    const token = getAccessToken();
    if (!token) { router.push("/login?redirect=/checkout"); return; }
    setLoading(true);
    const [cartRes, addrRes] = await Promise.all([
      authFetch("/api/cart"),
      authFetch("/api/addresses"),
    ]);
    const cartData = await cartRes.json();
    const addrData = await addrRes.json();
    if (cartData.success) { setCart(cartData.data); analytics.beginCheckout(cartData.data.total || 0); }
    if (addrData.success) {
      setAddresses(addrData.data.addresses || []);
      const defaultAddr = addrData.data.addresses?.find((a: any) => a.isDefault);
      if (defaultAddr) setAddressId(defaultAddr.id);
    }
    setLoading(false);
  }, [router]);

  useEffect(() => { loadData(); }, [loadData]);

  async function validateCoupon() {
    if (!couponCode.trim()) return;
    setCouponError(""); setCouponSuccess("");
    const res = await authFetch("/api/cart/validate-coupon", { method: "POST", body: JSON.stringify({ code: couponCode }) });
    const data = await res.json();
    if (data.success) { setCouponSuccess(data.message); loadData(); }
    else setCouponError(data.message || "كود خصم مش صحيح");
  }

  async function addAddress() {
    const res = await authFetch("/api/addresses", { method: "POST", body: JSON.stringify(newAddress) });
    const data = await res.json();
    if (data.success) { setAddresses((prev) => [...prev, data.data.address]); setAddressId(data.data.address.id); setShowAddressForm(false); setNewAddress({ title: "", fullAddress: "", city: "", area: "" }); }
  }

  async function placeOrder() {
    if (!addressId) return alert("اختار عنوان التوصيل");
    setPlacing(true);
    const res = await authFetch("/api/orders", { method: "POST", body: JSON.stringify({ addressId, paymentMethod, customerNote, couponCode }) });
    const data = await res.json();
    setPlacing(false);
    if (data.success) window.location.href = `/checkout/success?order=${data.data.order.orderNumber}`;
    else alert(data.message || "فشل الطلب");
  }

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-gray-50" dir="rtl"><p className="text-gray-500 text-lg">جاري التحميل...</p></div>;

  const items = cart?.items || [];
  const subtotal = cart?.subtotal || 0;
  const total = cart?.total || 0;
  const discount = cart?.discount || 0;
  const deliveryFee = cart?.deliveryFee || 0;
  const itemCount = cart?.itemCount || 0;

  if (itemCount === 0) return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 px-4" dir="rtl">
      <ShoppingCartIcon size={48} className="text-gray-300 mb-4" />
      <h2 className="text-xl font-bold text-gray-700 mb-2">السلة فاضية</h2>
      <p className="text-gray-500 mb-6">ضيف منتجات الأول</p>
      <button onClick={() => router.push("/products")} className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold">تصفح المنتجات</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4" dir="rtl">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-8">إتمام الشراء</h1>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800 mb-4"><MapPinIcon size={20} className="text-emerald-600" /> عنوان التوصيل</h2>
              {addresses.length > 0 ? (
                <div className="space-y-3">
                  {addresses.map((a: any) => (
                    <label key={a.id} className={`block p-4 rounded-xl border-2 cursor-pointer transition-all ${addressId === a.id ? "border-emerald-500 bg-emerald-50" : "border-gray-200 hover:border-gray-300"}`}>
                      <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="hidden" />
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold text-gray-800">{a.title || "عنوان"}</p>
                          <p className="text-sm text-gray-600 mt-1">{a.fullAddress}</p>
                          {a.city && <p className="text-xs text-gray-400">{a.city}{a.area ? ` - ${a.area}` : ""}</p>}
                        </div>
                        {addressId === a.id && <CheckIcon size={20} className="text-emerald-600 mt-1" />}
                      </div>
                    </label>
                  ))}
                </div>
              ) : <p className="text-gray-400 text-sm">مافيش عناوين محفوظة</p>}
              <button onClick={() => setShowAddressForm(!showAddressForm)} className="mt-4 text-sm font-medium text-emerald-600 hover:text-emerald-700">
                {showAddressForm ? "إلغاء" : "+ إضافة عنوان جديد"}
              </button>
              {showAddressForm && (
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <input placeholder="تصنيف (البيت، الشغل...)" value={newAddress.title} onChange={(e) => setNewAddress({ ...newAddress, title: e.target.value })} className="col-span-2 px-4 py-2.5 border border-gray-300 rounded-lg" />
                  <input placeholder="العنوان بالكامل *" required value={newAddress.fullAddress} onChange={(e) => setNewAddress({ ...newAddress, fullAddress: e.target.value })} className="col-span-2 px-4 py-2.5 border border-gray-300 rounded-lg" />
                  <input placeholder="المدينة" value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} className="px-4 py-2.5 border border-gray-300 rounded-lg" />
                  <input placeholder="المنطقة" value={newAddress.area} onChange={(e) => setNewAddress({ ...newAddress, area: e.target.value })} className="px-4 py-2.5 border border-gray-300 rounded-lg" />
                  <button onClick={addAddress} className="col-span-2 px-6 py-2.5 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700" disabled={!newAddress.fullAddress}>حفظ العنوان</button>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800 mb-4"><ShoppingCartIcon size={20} className="text-emerald-600" /> المنتجات ({itemCount})</h2>
              {items.map((item: any) => (
                <div key={item.id} className="flex items-center gap-4 py-3 border-b border-gray-50 last:border-0">
                  <div className="w-14 h-14 bg-gray-50 rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0">
                    {item.product?.imageUrl ? <img src={item.product.imageUrl} alt={item.product.name} loading="lazy" className="w-full h-full object-cover" /> : <ShoppingCartIcon size={20} className="text-gray-300" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{item.product?.name || `منتج #${item.productId}`}</p>
                    <p className="text-xs text-gray-400">الكمية: {item.quantity} × {(item.product?.price || 0).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</p>
                  </div>
                  <p className="text-sm font-semibold text-gray-800">{(item.total).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
              <h2 className="flex items-center gap-2 text-lg font-bold text-gray-800 mb-4"><CreditCardIcon size={20} className="text-emerald-600" /> طريقة الدفع</h2>
              <div className="space-y-3">
                {["CASH_ON_DELIVERY", "CARD", "BANK_TRANSFER"].map((m) => (
                  <label key={m} className={`block p-4 rounded-xl border-2 cursor-pointer transition-all ${paymentMethod === m ? "border-emerald-500 bg-emerald-50" : "border-gray-200 hover:border-gray-300"}`}>
                    <input type="radio" name="payment" checked={paymentMethod === m} onChange={() => setPaymentMethod(m)} className="hidden" />
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-gray-800">{m === "CASH_ON_DELIVERY" ? "الدفع عند الاستلام" : m === "CARD" ? "بطاقة ائتمان" : "تحويل بنكي"}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{m === "CASH_ON_DELIVERY" ? "ادفع لما تستلم" : m === "CARD" ? "ادفع ببطاقتك" : "حوّل لحساب البنك بتاعنا"}</p>
                      </div>
                      {paymentMethod === m && <CheckIcon size={20} className="text-emerald-600" />}
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div>
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 sticky top-24">
              <h2 className="text-lg font-bold text-gray-800 mb-4">ملخص الطلب</h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">المجموع الفرعي</span><span>{subtotal.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
                {discount > 0 && <div className="flex justify-between text-emerald-600"><span>الخصم</span><span>-{discount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>}
                <div className="flex justify-between"><span className="text-gray-500">رسوم التوصيل</span><span>{deliveryFee.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
                <hr />
                <div className="flex justify-between text-lg font-bold"><span>الإجمالي</span><span className="text-emerald-700">{total.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
              </div>
              <div className="mt-4">
                <div className="flex gap-2">
                  <input placeholder="كود الخصم" value={couponCode} onChange={(e) => setCouponCode(e.target.value)} className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm" />
                  <button onClick={validateCoupon} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200">تطبيق</button>
                </div>
                {couponError && <p className="text-red-500 text-xs mt-1">{couponError}</p>}
                {couponSuccess && <p className="text-emerald-600 text-xs mt-1">{couponSuccess}</p>}
              </div>
              <div className="mt-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">ملاحظات الطلب</label>
                <textarea value={customerNote} onChange={(e) => setCustomerNote(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" rows={2} placeholder="تعليمات خاصة..." />
              </div>
              <button onClick={placeOrder} disabled={placing || !addressId} className="w-full mt-6 py-3.5 bg-emerald-600 text-white rounded-xl font-bold text-lg hover:bg-emerald-700 disabled:opacity-50 transition-all shadow-lg shadow-emerald-200 hover:shadow-xl">
                {placing ? "جاري التنفيذ..." : `تأكيد الطلب • ${total.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
