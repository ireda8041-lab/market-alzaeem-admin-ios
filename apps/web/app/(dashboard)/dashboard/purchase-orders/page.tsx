"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-800",
  PENDING_APPROVAL: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-blue-100 text-blue-800",
  SENT: "bg-purple-100 text-purple-800",
  PARTIALLY_RECEIVED: "bg-orange-100 text-orange-800",
  RECEIVED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "مسودة",
  PENDING_APPROVAL: "بانتظار الموافقة",
  APPROVED: "تمت الموافقة",
  SENT: "تم الإرسال",
  PARTIALLY_RECEIVED: "مستلم جزئياً",
  RECEIVED: "مستلم",
  CANCELLED: "ملغي",
};

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (statusFilter) params.set("status", statusFilter);
      if (search) params.set("search", search);
      const res = await authFetch(`/api/purchase-orders?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      if (json.success) {
        setOrders(json.data.purchaseOrders);
        setTotalPages(json.data.totalPages);
      }
    } catch {
      setError("فشل تحميل أوامر الشراء");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  return (
    <div className="p-6" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">أوامر الشراء</h1>
        <Link
          href="/dashboard/purchase-orders/new"
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700"
        >
          + إنشاء أمر شراء جديد
        </Link>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {["", "DRAFT", "PENDING_APPROVAL", "APPROVED", "SENT", "PARTIALLY_RECEIVED", "RECEIVED", "CANCELLED"].map((s) => (
          <button
            key={s}
            onClick={() => { setStatusFilter(s); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              statusFilter === s
                ? "bg-emerald-600 text-white"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
            }`}
          >
            {s ? STATUS_LABELS[s] : "الكل"}
          </button>
        ))}
      </div>

      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => {
            const value = e.target.value;
            if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
            searchTimeoutRef.current = setTimeout(() => {
              setSearch(value);
              setPage(1);
            }, 500);
          }}
          placeholder="بحث برقم أمر الشراء..."
          className="border rounded-lg px-3 py-2 text-sm w-full max-w-xs"
        />
      </div>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      {loading ? (
        <div className="text-center py-12 text-gray-500">جاري التحميل...</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
          لا توجد أوامر شراء
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 text-right">
                <th className="p-3 text-sm font-semibold text-gray-600">رقم أمر الشراء</th>
                <th className="p-3 text-sm font-semibold text-gray-600">المورد</th>
                <th className="p-3 text-sm font-semibold text-gray-600">الحالة</th>
                <th className="p-3 text-sm font-semibold text-gray-600">الإجمالي</th>
                <th className="p-3 text-sm font-semibold text-gray-600">التاريخ</th>
                <th className="p-3 text-sm font-semibold text-gray-600"></th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="p-3 font-mono text-sm">{o.orderNumber}</td>
                  <td className="p-3 text-sm">{o.vendor?.companyName || "-"}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[o.status] || ""}`}>
                      {STATUS_LABELS[o.status] || o.status}
                    </span>
                  </td>
                  <td className="p-3 text-sm">{o.totalAmount?.toLocaleString("ar-EG")} ج.م</td>
                  <td className="p-3 text-sm text-gray-500">{new Date(o.createdAt).toLocaleDateString("ar-EG")}</td>
                  <td className="p-3">
                    <Link href={`/dashboard/purchase-orders/${o.id}`} className="text-emerald-600 hover:text-emerald-700 text-sm font-medium">
                      تفاصيل
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-6">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`px-3 py-1 rounded ${
                    page === p ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
