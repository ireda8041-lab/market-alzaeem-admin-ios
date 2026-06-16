"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING: { label: "قيد الانتظار", color: "bg-yellow-100 text-yellow-700" },
  ACCEPTED: { label: "مقبول", color: "bg-blue-100 text-blue-700" },
  PREPARING: { label: "قيد التحضير", color: "bg-indigo-100 text-indigo-700" },
  READY: { label: "جاهز", color: "bg-teal-100 text-teal-700" },
  OUT_FOR_DELIVERY: { label: "قيد التوصيل", color: "bg-purple-100 text-purple-700" },
  DELIVERED: { label: "تم التوصيل", color: "bg-emerald-100 text-emerald-700" },
  CANCELLED: { label: "ملغي", color: "bg-red-100 text-red-700" },
  REJECTED: { label: "مرفوض", color: "bg-red-100 text-red-700" },
  RETURNED: { label: "مرتجع", color: "bg-orange-100 text-orange-700" },
};

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState<any>(null);

  async function handleTrack(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setOrder(null);
    if (!orderNumber || !phone) {
      setError("من فضلك أدخل رقم الطلب ورقم الجوال");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`);
      const data = await res.json();
      if (data.success) setOrder(data.data.order);
      else setError(data.message || "الطلب غير موجود");
    } catch {
      setError("تعذر الاتصال بالخادم");
    }
    setLoading(false);
  }

  const s = (status: string) => statusMap[status] || { label: status, color: "bg-gray-100" };

  useEffect(() => {
    if (!order || order.status === "DELIVERED" || order.status === "CANCELLED" || order.status === "REJECTED" || order.status === "RETURNED") return;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/orders/track?orderNumber=${encodeURIComponent(orderNumber)}&phone=${encodeURIComponent(phone)}`);
        const data = await res.json();
        if (data.success) setOrder(data.data.order);
      } catch {}
    }, 15000);
    return () => clearInterval(interval);
  }, [order, orderNumber, phone]);

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <header className="border-b border-gray-100 bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-emerald-700">سوق الزعيم</Link>
          <Link href="/login" className="text-sm text-gray-600 hover:text-emerald-600">تسجيل الدخول</Link>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">تتبع الطلب</h1>
          <p className="text-gray-500 mt-2">أدخل رقم الطلب ورقم الجوال لمتابعة حالة طلبك</p>
        </div>

        <form onSubmit={handleTrack} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8 space-y-4">
          {error && <div className="p-3 bg-red-50 text-red-600 rounded-lg text-sm">{error}</div>}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">رقم الطلب</label>
            <input type="text" required dir="ltr" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="الطلب-000xxx" className="w-full px-4 py-3 border border-gray-300 rounded-xl text-left" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">رقم الجوال</label>
            <input type="tel" required dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)}
              placeholder="05xxxxxxxx" className="w-full px-4 py-3 border border-gray-300 rounded-xl text-left" />
          </div>
          <button type="submit" disabled={loading} className="w-full py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 disabled:opacity-50">
            {loading ? "جاري البحث..." : "تتبع الطلب"}
          </button>
        </form>

        {order && (
          <div className="mt-8 space-y-4">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold">طلب {order.orderNumber}</h2>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${s(order.status).color}`}>{s(order.status).label}</span>
              </div>
              <p className="text-sm text-gray-500 mt-1">{new Date(order.createdAt).toLocaleString("ar-EG")}</p>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
              <h3 className="font-semibold mb-3">المنتجات</h3>
              <div className="space-y-2">
                {order.items.map((item: any, idx: number) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span>{item.quantity}x {item.name}</span>
                    <span className="font-medium">{(item.total).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 pt-3 border-t space-y-1 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">المجموع</span><span>{(order.subtotal).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
                {order.discountAmount > 0 && <div className="flex justify-between"><span className="text-gray-500">الخصم</span><span className="text-emerald-600">-{(order.discountAmount).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>}
                <div className="flex justify-between"><span className="text-gray-500">التوصيل</span><span>{(order.deliveryFee).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
                <div className="flex justify-between font-bold text-lg pt-2 border-t"><span>الإجمالي</span><span>{(order.totalAmount).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
              </div>
            </div>

            {order.statusHistory?.length > 0 && (
              <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
                <h3 className="font-semibold mb-3">سجل الحالة</h3>
                <div className="space-y-3">
                  {order.statusHistory.map((h: any, idx: number) => (
                    <div key={idx} className="flex items-center gap-3">
                      <span className={`px-2 py-1 rounded-full text-xs font-medium ${s(h.status).color}`}>{s(h.status).label}</span>
                      <span className="text-sm text-gray-500">{new Date(h.date).toLocaleString("ar-EG")}</span>
                      {h.note && <span className="text-sm text-gray-400">- {h.note}</span>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
