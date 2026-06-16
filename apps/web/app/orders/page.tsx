"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authFetch, getAccessToken } from "@/lib/auth-client";
import { UserHeader, UserFooter } from "@/components/user/layout";
import { useRealtime } from "@/lib/use-realtime";

const fmt = (n: number) => n.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const statusMap: Record<string, { label: string; color: string }> = {
  PENDING: { label: "قيد الانتظار", color: "bg-amber-100 text-amber-700 border-amber-200" },
  ACCEPTED: { label: "مقبول", color: "bg-blue-100 text-blue-700 border-blue-200" },
  PREPARING: { label: "قيد التحضير", color: "bg-indigo-100 text-indigo-700 border-indigo-200" },
  READY: { label: "جاهز", color: "bg-teal-100 text-teal-700 border-teal-200" },
  OUT_FOR_DELIVERY: { label: "قيد التوصيل", color: "bg-purple-100 text-purple-700 border-purple-200" },
  DELIVERED: { label: "تم التوصيل", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  CANCELLED: { label: "ملغي", color: "bg-red-100 text-red-700 border-red-200" },
  REJECTED: { label: "مرفوض", color: "bg-red-100 text-red-700 border-red-200" },
  RETURNED: { label: "مرتجع", color: "bg-orange-100 text-orange-700 border-orange-200" },
};

export default function MyOrdersPage() {
  const router = useRouter();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"current" | "past">("current");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchOrders = useCallback(async () => {
    const token = getAccessToken();
    if (!token) { router.push("/login?redirect=/orders"); return; }
    setLoading(true);
    const statusFilter = tab === "current" ? "PENDING,ACCEPTED,PREPARING,READY,OUT_FOR_DELIVERY" : "DELIVERED,CANCELLED,REJECTED,RETURNED";
    const res = await authFetch(`/api/orders/my?page=${page}&limit=10&status=${statusFilter}`);
    const data = await res.json();
    if (data.success) {
      setOrders(data.data.orders);
      setTotalPages(data.data.pagination?.totalPages || 1);
      setTotal(data.data.pagination?.total || 0);
    }
    setLoading(false);
  }, [page, tab, router]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  useRealtime("order_status_changed", () => { fetchOrders(); });

  function renderOrders() {
    if (loading) {
      return (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-6">
              <div className="flex justify-between mb-4">
                <div className="h-5 w-24 bg-gray-200 rounded animate-pulse" />
                <div className="h-5 w-16 bg-gray-200 rounded animate-pulse" />
              </div>
              <div className="h-4 w-48 bg-gray-200 rounded animate-pulse" />
            </div>
          ))}
        </div>
      );
    }

    if (orders.length === 0) {
      return (
        <div className="text-center py-16">
          <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-emerald-400" style={{ fontSize: "2rem", fontVariationSettings: "'FILL' 0" }}>receipt_long</span>
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-2">{tab === "current" ? "مافيش طلبات حالية" : "مافيش طلبات سابقة"}</h3>
          <p className="text-gray-400 mb-6">ابدأ التسوق واعمل طلبك الأول</p>
          <Link href="/products" className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold">تصفح المنتجات</Link>
        </div>
      );
    }

    return (
      <div className="space-y-4">
        {orders.map((order: any) => {
          const s = statusMap[order.status] || { label: order.status, color: "bg-gray-100 text-gray-700 border-gray-200" };
          const firstItem = order.items?.[0];
          const itemsCount = order.items?.length || 0;
          return (
            <div key={order.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-mono font-bold text-gray-800 text-lg" dir="ltr">#{order.orderNumber}</p>
                  <p className="text-sm text-gray-400">{new Date(order.createdAt).toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" })}</p>
                </div>
                <span className={`px-3 py-1.5 rounded-lg text-sm font-medium border ${s.color}`}>{s.label}</span>
              </div>

              <div className="flex items-center gap-3 mb-3">
                {firstItem?.product?.imageUrl ? (
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-gray-50">
                    <img src={firstItem.product.imageUrl} alt={firstItem.product.name} loading="lazy" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-12 h-12 rounded-lg bg-gray-50 flex items-center justify-center">
                    <span className="material-symbols-outlined text-gray-300" style={{ fontSize: "1.2rem" }}>inventory_2</span>
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-700 truncate">{firstItem?.product?.name || "منتج"}</p>
                  {itemsCount > 1 && <p className="text-xs text-gray-400">+{itemsCount - 1} منتجات أخرى</p>}
                </div>
                <p className="font-bold text-emerald-600">{fmt(order.totalAmount)} ج.م</p>
              </div>

              <div className="flex gap-3">
                <Link href={`/track-order?orderNumber=${order.orderNumber}`} className="flex-1 text-center py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:border-emerald-300 hover:text-emerald-600 transition-colors">
                  تتبع الطلب
                </Link>
                {order.status === "PENDING" && (
                  <button onClick={() => cancelOrder(order.id, order.orderNumber)} className="flex-1 text-center py-2.5 bg-red-50 border border-red-200 text-red-600 rounded-xl text-sm font-medium hover:bg-red-100 transition-colors">
                    إلغاء الطلب
                  </button>
                )}
                {order.status === "DELIVERED" && (
                  <button onClick={() => reorder(order.id)} className="flex-1 text-center py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors">
                    إعادة الطلب
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {totalPages > 1 && (
          <div className="flex justify-center gap-3 mt-6">
            <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
              className="px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium hover:border-emerald-300 disabled:opacity-50 transition-colors">السابق</button>
            <span className="px-4 py-2.5 text-sm text-gray-500">صفحة {page} من {totalPages}</span>
            <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
              className="px-5 py-2.5 bg-white border border-gray-200 rounded-xl text-sm font-medium hover:border-emerald-300 disabled:opacity-50 transition-colors">التالي</button>
          </div>
        )}
      </div>
    );
  }

  async function reorder(orderId: number) {
    const res = await authFetch("/api/orders/reorder", { method: "POST", body: JSON.stringify({ orderId }) });
    const data = await res.json();
    if (data.success) router.push("/cart");
  }

  async function cancelOrder(orderId: number, orderNumber: string) {
    if (!confirm(`هل أنت متأكد من إلغاء الطلب #${orderNumber}؟`)) return;
    const res = await authFetch(`/api/orders/${orderId}`, { method: "PATCH" });
    const data = await res.json();
    if (data.success) {
      fetchOrders();
    } else {
      alert(data.message || "حدث خطأ أثناء إلغاء الطلب");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col" dir="rtl">
      <UserHeader />

      <div className="flex-1 max-w-4xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">طلباتي</h1>

        <div className="flex gap-3 mb-6">
          <button onClick={() => { setTab("current"); setPage(1); }}
            className={`px-5 py-2.5 rounded-xl font-medium transition-colors ${tab === "current" ? "bg-emerald-600 text-white shadow-md" : "bg-white text-gray-600 border border-gray-200 hover:border-emerald-300"}`}>
            الحالية
          </button>
          <button onClick={() => { setTab("past"); setPage(1); }}
            className={`px-5 py-2.5 rounded-xl font-medium transition-colors ${tab === "past" ? "bg-emerald-600 text-white shadow-md" : "bg-white text-gray-600 border border-gray-200 hover:border-emerald-300"}`}>
            السابقة
          </button>
        </div>

        {renderOrders()}
        <UserFooter/>
      </div>
    </div>
  );
}