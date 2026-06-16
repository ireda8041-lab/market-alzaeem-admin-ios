"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-blue-100 text-blue-800",
  REJECTED: "bg-red-100 text-red-800",
  INSPECTING: "bg-purple-100 text-purple-800",
  REFUNDED: "bg-green-100 text-green-800",
  CLOSED: "bg-gray-100 text-gray-800",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "قيد الانتظار",
  APPROVED: "تمت الموافقة",
  REJECTED: "مرفوض",
  INSPECTING: "قيد الفحص",
  REFUNDED: "تم الاسترداد",
  CLOSED: "مغلق",
};

export default function ReturnsPage() {
  const [returns, setReturns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const fetchReturns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (statusFilter) params.set("status", statusFilter);
      const res = await authFetch(`/api/returns?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      if (json.success) {
        setReturns(json.data.returns);
        setTotalPages(json.data.totalPages);
      }
    } catch {
      setError("فشل تحميل طلبات الإرجاع");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchReturns(); }, [fetchReturns]);

  return (
    <div className="p-6" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">طلبات الإرجاع والاسترداد</h1>
      </div>

      <div className="flex gap-2 mb-4 flex-wrap">
        {["", "PENDING", "APPROVED", "REJECTED", "INSPECTING", "REFUNDED", "CLOSED"].map((s) => (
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

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      {loading ? (
        <div className="text-center py-12 text-gray-500">جاري التحميل...</div>
      ) : returns.length === 0 ? (
        <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
          لا توجد طلبات إرجاع
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 text-right">
                <th className="p-3 text-sm font-semibold text-gray-600">رقم الإرجاع</th>
                <th className="p-3 text-sm font-semibold text-gray-600">العميل</th>
                <th className="p-3 text-sm font-semibold text-gray-600">الطلب</th>
                <th className="p-3 text-sm font-semibold text-gray-600">السبب</th>
                <th className="p-3 text-sm font-semibold text-gray-600">المبلغ</th>
                <th className="p-3 text-sm font-semibold text-gray-600">الحالة</th>
                <th className="p-3 text-sm font-semibold text-gray-600">التاريخ</th>
                <th className="p-3 text-sm font-semibold text-gray-600"></th>
              </tr>
            </thead>
            <tbody>
              {returns.map((r) => (
                <tr key={r.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="p-3 font-mono text-sm">{r.returnNumber}</td>
                  <td className="p-3 text-sm">{r.user?.name || "-"}</td>
                  <td className="p-3 text-sm">{r.order?.orderNumber || "-"}</td>
                  <td className="p-3 text-sm max-w-[200px] truncate">{r.reason}</td>
                  <td className="p-3 text-sm">{r.refundAmount?.toLocaleString("ar-EG")} ج.م</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[r.status] || ""}`}>
                      {STATUS_LABELS[r.status] || r.status}
                    </span>
                  </td>
                  <td className="p-3 text-sm text-gray-500">{new Date(r.createdAt).toLocaleDateString("ar-EG")}</td>
                  <td className="p-3">
                    <Link href={`/dashboard/returns/${r.id}`} className="text-emerald-600 hover:text-emerald-700 text-sm font-medium">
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
