"use client";

import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth-client";
import { StatusBadge } from "@/components/dashboard";
import { DashboardImage } from "@/components/dashboard/DashboardImage";

function MaterialIcon({ icon, className = "" }: { icon: string; className?: string }) {
  return (
    <span className={`material-symbols-outlined ${className}`} style={{ fontVariationSettings: "'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24", fontSize: "1.25rem", lineHeight: 1, verticalAlign: "middle" }}>{icon}</span>
  );
}

interface Batch {
  id: number; batchNumber: string | null; quantity: number;
  expiryDate: string | null; receivedDate: string;
  product: { id: number; name: string; slug: string; sku: string | null; imageUrl: string | null; price: number };
  branch: { id: number; name: string };
}

export default function InventoryBatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [branches, setBranches] = useState<{ id: number; name: string }[]>([]);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [filterExpiring, setFilterExpiring] = useState(false);

  useEffect(() => {
    authFetch("/api/admin/branches").then(r => r.json()).then(d => {
      if (d.success) setBranches(d.data.branches || []);
    }).catch(() => {});
  }, []);

  useEffect(() => { setPage(1); }, [selectedBranch, search, filterExpiring]);
  useEffect(() => { fetchBatches(); }, [selectedBranch, page, filterExpiring]);

  async function fetchBatches() {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (selectedBranch) params.set("branchId", selectedBranch);
      if (filterExpiring) params.set("expiringSoon", "true");
      params.set("page", String(page));
      if (search) params.set("search", search);
      const res = await authFetch(`/api/admin/inventory/batches?${params.toString()}`);
      const d = await res.json();
      if (d.success) {
        setBatches(d.data.batches);
        setTotalPages(d.data.totalPages);
      }
    } catch {}
    setLoading(false);
  }

  function getExpiryStatus(date: string | null): "success" | "warning" | "error" | "default" {
    if (!date) return "default";
    const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
    if (days < 0) return "error";
    if (days <= 7) return "error";
    if (days <= 30) return "warning";
    return "success";
  }

  function getExpiryLabel(date: string | null): string {
    if (!date) return "بدون تاريخ صلاحية";
    const days = Math.ceil((new Date(date).getTime() - Date.now()) / 86400000);
    if (days < 0) return `منتهية الصلاحية (منذ ${Math.abs(days)} يوم)`;
    if (days === 0) return "تنتهي اليوم";
    if (days === 1) return "تنتهي غداً";
    return `تنتهي بعد ${days} يوم`;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">إدارة الصلاحية</h1>
          <p className="text-sm text-on-surface-variant mt-1">متابعة تواريخ انتهاء صلاحية المنتجات حسب الباتش</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="ابحث عن منتج..." className="input flex-1 min-w-[200px]" />
        <select value={selectedBranch} onChange={(e) => setSelectedBranch(e.target.value)} className="input w-48">
          <option value="">كل الفروع</option>
          {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        <button onClick={() => { setFilterExpiring(!filterExpiring); }} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${filterExpiring ? "bg-amber-100 text-amber-800 border border-amber-300" : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"}`}>
          <MaterialIcon icon="warning" /> تنتهي قريباً (30 يوم)
        </button>
      </div>

      <div className="bg-surface rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50/50">
                <th className="text-right px-6 py-4 text-xs font-medium text-on-surface-variant">المنتج</th>
                <th className="text-right px-6 py-4 text-xs font-medium text-on-surface-variant">الفرع</th>
                <th className="text-right px-6 py-4 text-xs font-medium text-on-surface-variant">رقم الباتش</th>
                <th className="text-right px-6 py-4 text-xs font-medium text-on-surface-variant">الكمية</th>
                <th className="text-right px-6 py-4 text-xs font-medium text-on-surface-variant">تاريخ الصلاحية</th>
                <th className="text-right px-6 py-4 text-xs font-medium text-on-surface-variant">تاريخ الاستلام</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12 text-on-surface-variant">جاري التحميل...</td></tr>
              ) : batches.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-on-surface-variant">لا توجد باتشات</td></tr>
              ) : batches.map((batch) => {
                const expiryStatus = getExpiryStatus(batch.expiryDate);
                return (
                  <tr key={batch.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <DashboardImage src={batch.product.imageUrl} alt={batch.product.name} className="w-10 h-10 rounded-lg object-cover bg-gray-100" />
                        <div>
                          <p className="text-sm font-medium text-on-surface">{batch.product.name}</p>
                          <p className="text-xs text-on-surface-variant">{batch.product.sku || "بدون SKU"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-on-surface-variant">{batch.branch.name}</td>
                    <td className="px-6 py-4 text-sm">{batch.batchNumber || "—"}</td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-bold">{batch.quantity}</span>
                    </td>
                    <td className="px-6 py-4">
                      {batch.expiryDate ? (
                        <div className="flex items-center gap-2">
                          <StatusBadge status={expiryStatus === "error" ? "error" : expiryStatus === "warning" ? "warning" : "success"} label={new Date(batch.expiryDate).toLocaleDateString("ar-EG")} />
                          <span className={`text-xs ${expiryStatus === "error" ? "text-red-600" : expiryStatus === "warning" ? "text-amber-600" : "text-green-600"}`}>
                            ({getExpiryLabel(batch.expiryDate)})
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-on-surface-variant">بدون تاريخ</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-on-surface-variant">{new Date(batch.receivedDate).toLocaleDateString("ar-EG")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <button key={p} onClick={() => setPage(p)} className={`w-10 h-10 rounded-lg text-sm font-bold transition-colors ${p === page ? "bg-brand text-white" : "border border-gray-200 text-on-surface-variant hover:bg-gray-50"}`}>{p}</button>
          ))}
        </div>
      )}
    </div>
  );
}
