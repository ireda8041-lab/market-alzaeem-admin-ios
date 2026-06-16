"use client";

function MaterialIcon({ icon, className = "", fill = false }: { icon: string; className?: string; fill?: boolean }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{ fontVariationSettings: fill ? "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24" : undefined, fontSize: "1.25rem", lineHeight: 1, verticalAlign: "middle" }}
    >
      {icon}
    </span>
  );
}

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import Link from "next/link";

export default function VendorDetailPage() {
  const { id } = useParams();
  const { addToast } = useToast();
  const [vendor, setVendor] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [commissionFilter, setCommissionFilter] = useState("");
  const [selectedCommissions, setSelectedCommissions] = useState<number[]>([]);

  useEffect(() => { fetchVendor(); }, [id]);

  async function fetchVendor() {
    setLoading(true);
    try {
      const res = await authFetch(`/api/admin/vendors/${id}`);
      const data = await res.json();
      if (data.success) {
        setVendor(data.data.vendor);
        setStats(data.data.stats);
      }
    } catch { addToast("فشل تحميل بيانات المورد", "error"); }
    setLoading(false);
  }

  async function markAsPaid() {
    if (selectedCommissions.length === 0) { addToast("اختر العمولات أولاً", "error"); return; }
    try {
      const res = await authFetch(`/api/admin/vendors/${id}/commission`, {
        method: "PATCH",
        body: JSON.stringify({ commissionIds: selectedCommissions, status: "PAID" }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم تحديث العمولات", "success");
        setSelectedCommissions([]);
        fetchVendor();
      }
    } catch { addToast("فشل تحديث العمولات", "error"); }
  }

  function toggleCommission(cId: number) {
    setSelectedCommissions(prev =>
      prev.includes(cId) ? prev.filter(x => x !== cId) : [...prev, cId]
    );
  }

  if (loading && !vendor) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="card p-6"><div className="skeleton h-16 w-full" /></div>)}
        </div>
        <div className="card p-6"><div className="skeleton h-48 w-full" /></div>
      </div>
    );
  }

  if (!vendor) {
    return <div className="empty-state py-12"><MaterialIcon icon="error" className="text-4xl text-on-surface-variant/40" /><div className="empty-state-text">المورد غير موجود</div></div>;
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <nav className="flex items-center gap-2 text-sm text-on-surface-variant mb-2">
          <Link href="/dashboard" className="hover:text-primary">الرئيسية</Link>
          <MaterialIcon icon="chevron_left" className="text-xs" />
          <Link href="/dashboard/vendors" className="hover:text-primary">الموردين</Link>
          <MaterialIcon icon="chevron_left" className="text-xs" />
          <span className="text-primary font-medium">{vendor.companyName}</span>
        </nav>
      </div>

      {/* Vendor Info Card */}
      <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 p-8">
        <div className="flex items-start gap-6">
          <div className="w-16 h-16 rounded-2xl bg-tertiary-fixed-dim flex items-center justify-center text-on-tertiary-fixed shrink-0">
            <MaterialIcon icon="store" className="text-3xl" />
          </div>
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-headline font-bold text-on-surface">{vendor.companyName}</h1>
                <p className="text-on-surface-variant mt-1">{vendor.contactName}</p>
              </div>
              <span className={`px-3 py-1.5 rounded-full text-xs font-bold ${vendor.isActive ? "bg-green-100 text-green-700" : "bg-error-container text-error"}`}>
                {vendor.isActive ? "نشط" : "غير نشط"}
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mt-6">
              <div>
                <p className="text-xs text-on-surface-variant mb-1">رقم الهاتف</p>
                <p className="font-bold text-on-surface font-label" dir="ltr">{vendor.phone}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant mb-1">البريد الإلكتروني</p>
                <p className="font-bold text-on-surface">{vendor.email || "-"}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant mb-1">الفرع التابع له</p>
                <p className="font-bold text-on-surface">{vendor.branch?.name || "بدون فرع"}</p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant mb-1">نسبة العمولة</p>
                <p className="font-bold text-on-surface">{vendor.commissionPct}%</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="card p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-on-surface-variant">إجمالي المبيعات</span>
              <MaterialIcon icon="payments" className="text-primary" />
            </div>
            <div className="text-2xl font-headline font-bold text-on-surface">{stats.totalSales.toLocaleString("ar-EG")} ج.م</div>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-on-surface-variant">العمولات المدفوعة</span>
              <MaterialIcon icon="check_circle" className="text-green-600" />
            </div>
            <div className="text-2xl font-headline font-bold text-on-surface">{stats.totalCommissionsPaid.toLocaleString("ar-EG")} ج.م</div>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-on-surface-variant">العمولات المعلقة</span>
              <MaterialIcon icon="pending" className="text-tertiary" />
            </div>
            <div className="text-2xl font-headline font-bold text-on-surface">{stats.pendingCommissions}</div>
          </div>
          <div className="card p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-on-surface-variant">عدد المنتجات</span>
              <MaterialIcon icon="inventory_2" className="text-primary" />
            </div>
            <div className="text-2xl font-headline font-bold text-on-surface">{stats.totalProducts}</div>
          </div>
        </div>
      )}

      {/* Products by this vendor */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-header-title">منتجات المورد</h3>
          <span className="text-xs text-on-surface-variant">{vendor._count?.products || 0} منتج</span>
        </div>
        {vendor.products && vendor.products.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right">
              <thead>
                <tr className="bg-surface-container-low/50 border-b border-outline-variant/60">
                  <th className="px-6 py-4 font-bold text-xs text-secondary">المنتج</th>
                  <th className="px-6 py-4 font-bold text-xs text-secondary">التصنيف</th>
                  <th className="px-6 py-4 font-bold text-xs text-secondary">السعر</th>
                  <th className="px-6 py-4 font-bold text-xs text-secondary">المخزون</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {vendor.products.slice(0, 10).map((p: any) => (
                  <tr key={p.id} className="hover:bg-surface-container-low/30">
                    <td className="px-6 py-4 text-sm font-medium text-on-surface">{p.name}</td>
                    <td className="px-6 py-4 text-sm">{p.category?.name || "-"}</td>
                    <td className="px-6 py-4 text-sm font-label">{p.price.toLocaleString("ar-EG")} ج.م</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-2 py-0.5 rounded-full text-xs ${p.stock > 10 ? "bg-green-100 text-green-700" : p.stock > 0 ? "bg-tertiary-fixed text-tertiary" : "bg-error-container text-error"}`}>
                        {p.stock}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state py-8">
            <MaterialIcon icon="inventory_2" className="text-3xl text-on-surface-variant/40" />
            <div className="empty-state-text">لا توجد منتجات لهذا المورد</div>
          </div>
        )}
      </div>

      {/* Commission History */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-header-title">سجل العمولات</h3>
          <div className="flex items-center gap-3">
            <select value={commissionFilter} onChange={(e) => setCommissionFilter(e.target.value)}
              className="text-sm py-2 px-3 bg-surface rounded-lg border border-outline-variant/60">
              <option value="">كل الحالات</option>
              <option value="PENDING">معلقة</option>
              <option value="PAID">مدفوعة</option>
              <option value="CANCELLED">ملغية</option>
            </select>
            {selectedCommissions.length > 0 && (
              <button onClick={markAsPaid} className="btn btn-primary btn-sm">
                <MaterialIcon icon="payments" className="text-sm" />
                <span>تحديد كمدفوع</span>
              </button>
            )}
          </div>
        </div>
        {vendor.commissions && vendor.commissions.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-right">
              <thead>
                <tr className="bg-surface-container-low/50 border-b border-outline-variant/60">
                  <th className="px-6 py-4 font-bold text-xs text-secondary w-10">
                    <input type="checkbox" onChange={() => {
                      if (selectedCommissions.length === vendor.commissions.length) setSelectedCommissions([]);
                      else setSelectedCommissions(vendor.commissions.map((c: any) => c.id));
                    }} className="checkbox" />
                  </th>
                  <th className="px-6 py-4 font-bold text-xs text-secondary">رقم الطلب</th>
                  <th className="px-6 py-4 font-bold text-xs text-secondary">المبلغ</th>
                  <th className="px-6 py-4 font-bold text-xs text-secondary">النسبة</th>
                  <th className="px-6 py-4 font-bold text-xs text-secondary">الحالة</th>
                  <th className="px-6 py-4 font-bold text-xs text-secondary">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/30">
                {vendor.commissions.map((c: any) => (
                  <tr key={c.id} className="hover:bg-surface-container-low/30">
                    <td className="px-6 py-4">
                      <input type="checkbox" checked={selectedCommissions.includes(c.id)} onChange={() => toggleCommission(c.id)} className="checkbox" />
                    </td>
                    <td className="px-6 py-4 text-sm font-label">{c.order?.orderNumber || `#${c.orderId}`}</td>
                    <td className="px-6 py-4 text-sm font-label">{c.amount.toLocaleString("ar-EG")} ج.م</td>
                    <td className="px-6 py-4 text-sm">{c.rate}%</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                        c.status === "PAID" ? "bg-green-100 text-green-700" :
                        c.status === "PENDING" ? "bg-tertiary-fixed text-tertiary" :
                        "bg-error-container text-error"
                      }`}>
                        {c.status === "PAID" ? "مدفوعة" : c.status === "PENDING" ? "معلقة" : "ملغية"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-on-surface-variant">{new Date(c.createdAt).toLocaleDateString("ar-EG")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state py-8">
            <MaterialIcon icon="payments" className="text-3xl text-on-surface-variant/40" />
            <div className="empty-state-text">لا توجد عمولات لهذا المورد</div>
          </div>
        )}
      </div>

      <Link href="/dashboard/vendors" className="inline-flex items-center gap-2 text-primary hover:underline text-sm">
        <MaterialIcon icon="arrow_forward" />
        <span>العودة إلى قائمة الموردين</span>
      </Link>
    </div>
  );
}
