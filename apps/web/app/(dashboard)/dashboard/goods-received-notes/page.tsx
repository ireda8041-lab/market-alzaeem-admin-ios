"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";

export default function GoodsReceivedNotesPage() {
  const [grns, setGrns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const fetchGrns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      const res = await authFetch(`/api/goods-received-notes?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      if (json.success) {
        setGrns(json.data.grns);
        setTotalPages(json.data.totalPages);
      }
    } catch {
      setError("فشل تحميل إذونات الاستلام");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchGrns(); }, [fetchGrns]);

  return (
    <div className="p-6" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">إذونات الاستلام</h1>
        <Link
          href="/dashboard/goods-received-notes/new"
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700"
        >
          + إذن استلام جديد
        </Link>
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
          placeholder="بحث برقم إذن الاستلام..."
          className="border rounded-lg px-3 py-2 text-sm w-full max-w-xs"
        />
      </div>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      {loading ? (
        <div className="text-center py-12 text-gray-500">جاري التحميل...</div>
      ) : grns.length === 0 ? (
        <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
          لا توجد إذونات استلام
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 text-right">
                <th className="p-3 text-sm font-semibold text-gray-600">رقم الإذن</th>
                <th className="p-3 text-sm font-semibold text-gray-600">أمر الشراء</th>
                <th className="p-3 text-sm font-semibold text-gray-600">المورد</th>
                <th className="p-3 text-sm font-semibold text-gray-600">التاريخ</th>
                <th className="p-3 text-sm font-semibold text-gray-600">عدد المنتجات</th>
                <th className="p-3 text-sm font-semibold text-gray-600"></th>
              </tr>
            </thead>
            <tbody>
              {grns.map((g) => (
                <tr key={g.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="p-3 font-mono text-sm">{g.grnNumber}</td>
                  <td className="p-3 text-sm">{g.purchaseOrder?.orderNumber || "-"}</td>
                  <td className="p-3 text-sm">{g.purchaseOrder?.vendor?.companyName || "-"}</td>
                  <td className="p-3 text-sm text-gray-500">{new Date(g.createdAt).toLocaleDateString("ar-EG")}</td>
                  <td className="p-3 text-sm">{g._count?.items || 0}</td>
                  <td className="p-3">
                    <Link href={`/dashboard/goods-received-notes/${g.id}`} className="text-emerald-600 hover:text-emerald-700 text-sm font-medium">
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
