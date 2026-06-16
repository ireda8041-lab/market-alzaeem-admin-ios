"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [error, setError] = useState<string | null>(null);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      const res = await authFetch(`/api/suppliers?${params}`);
      if (!res.ok) throw new Error("Failed to fetch");
      const json = await res.json();
      if (json.success) {
        setSuppliers(json.data.suppliers);
        setTotalPages(json.data.totalPages);
      }
    } catch {
      setError("فشل تحميل الموردين");
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => { fetchSuppliers(); }, [fetchSuppliers]);

  return (
    <div className="p-6" dir="rtl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">الموردين</h1>
        <Link
          href="/dashboard/suppliers/new"
          className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700"
        >
          + مورد جديد
        </Link>
      </div>

      <div className="mb-4">
        <input
          type="text"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="بحث باسم المورد أو رقم الهاتف..."
          className="border rounded-lg px-3 py-2 text-sm w-full max-w-xs"
        />
      </div>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      {loading ? (
        <div className="text-center py-12 text-gray-500">جاري التحميل...</div>
      ) : suppliers.length === 0 ? (
        <div className="text-center py-12 text-gray-500 bg-gray-50 rounded-lg">
          لا يوجد موردين
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50 text-right">
                <th className="p-3 text-sm font-semibold text-gray-600">اسم الشركة</th>
                <th className="p-3 text-sm font-semibold text-gray-600">جهة الاتصال</th>
                <th className="p-3 text-sm font-semibold text-gray-600">الهاتف</th>
                <th className="p-3 text-sm font-semibold text-gray-600">البريد الإلكتروني</th>
                <th className="p-3 text-sm font-semibold text-gray-600">الحالة</th>
                <th className="p-3 text-sm font-semibold text-gray-600"></th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((s) => (
                <tr key={s.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="p-3 text-sm font-medium">{s.companyName}</td>
                  <td className="p-3 text-sm">{s.contactName || "-"}</td>
                  <td className="p-3 text-sm font-mono">{s.phone}</td>
                  <td className="p-3 text-sm">{s.email || "-"}</td>
                  <td className="p-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                      s.isActive ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    }`}>
                      {s.isActive ? "نشط" : "غير نشط"}
                    </span>
                  </td>
                  <td className="p-3">
                    <Link href={`/dashboard/suppliers/${s.id}`} className="text-emerald-600 hover:text-emerald-700 text-sm font-medium">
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
