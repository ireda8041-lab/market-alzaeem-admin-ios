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
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import Modal from "@/components/dashboard/Modal";
import FormInput from "@/components/dashboard/form/FormInput";
import FormSelect from "@/components/dashboard/form/FormSelect";
import Link from "next/link";

export default function VendorsPage() {
  const { addToast } = useToast();
  const [vendors, setVendors] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({ companyName: "", contactName: "", phone: "", email: "", commissionPct: "0", branchId: "", isActive: true });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");

  useEffect(() => { fetchVendors(); }, [page]);
  useEffect(() => { fetchBranches(); }, []);

  async function fetchVendors() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      const res = await authFetch(`/api/admin/vendors?${params}`);
      const data = await res.json();
      if (data.success) { setVendors(data.data.vendors); setTotalPages(data.data.pagination?.totalPages || 1); }
    } catch { addToast("فشل تحميل الموردين", "error"); }
    setLoading(false);
  }

  async function fetchBranches() {
    try {
      const res = await authFetch("/api/admin/branches?limit=200");
      const data = await res.json();
      if (data.success) setBranches(data.data.branches || []);
    } catch {}
  }

  function handleSearch() {
    setPage(1);
    fetchVendors();
  }

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    try {
      const payload = {
        companyName: form.companyName,
        contactName: form.contactName,
        phone: form.phone,
        email: form.email || null,
        commissionPct: parseFloat(form.commissionPct) || 0,
        branchId: form.branchId ? parseInt(form.branchId) : null,
      };

      if (editingId) {
        await authFetch(`/api/admin/vendors/${editingId}`, { method: "PATCH", body: JSON.stringify(payload) });
        addToast("تم تحديث المورد", "success");
      } else {
        await authFetch("/api/admin/vendors", { method: "POST", body: JSON.stringify(payload) });
        addToast("تم إنشاء المورد", "success");
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ companyName: "", contactName: "", phone: "", email: "", commissionPct: "0", branchId: "", isActive: true });
      fetchVendors();
    } catch { addToast("فشل الحفظ", "error"); }
  }

  async function toggleActive(vendorId: number, currentActive: boolean) {
    try {
      await authFetch(`/api/admin/vendors/${vendorId}`, { method: "PATCH", body: JSON.stringify({ isActive: !currentActive }) });
      addToast(!currentActive ? "تم تفعيل المورد" : "تم تعطيل المورد", "success");
      fetchVendors();
    } catch { addToast("فشل التحديث", "error"); }
  }

  function openEdit(v: any) {
    setEditingId(v.id);
    setForm({
      companyName: v.companyName,
      contactName: v.contactName,
      phone: v.phone,
      email: v.email || "",
      commissionPct: String(v.commissionPct),
      branchId: v.branchId ? String(v.branchId) : "",
      isActive: v.isActive,
    });
    setShowForm(true);
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <nav className="flex items-center gap-2 text-sm text-on-surface-variant mb-2">
          <span>الإدارة</span>
          <MaterialIcon icon="chevron_left" className="text-xs" />
          <span className="text-primary font-medium">الموردين</span>
        </nav>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-headline font-bold text-on-surface tracking-tight">إدارة الموردين</h1>
          <p className="text-on-surface-variant mt-2 max-w-md">إدارة الموردين والمنتجين والعلامات التجارية المتعاونة مع سوق الزعيم.</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ companyName: "", contactName: "", phone: "", email: "", commissionPct: "0", branchId: "", isActive: true }); }}
          className="flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-lg font-bold shadow-sm hover:opacity-90 transition-all active:scale-95">
          <MaterialIcon icon="person_add" />
          <span>إضافة مورد جديد</span>
        </button>
      </div>

      {loading && vendors.length === 0 ? (
        <div className="space-y-6">
          <div className="card p-6"><div className="skeleton h-12 w-full" /></div>
          <div className="table-wrap">{[1, 2, 3].map(r => <div key={r} className="skeleton h-12 w-full my-2" />)}</div>
        </div>
      ) : (
        <>
          <div className="bg-surface-container-low rounded-xl p-6 border border-outline-variant/40 flex flex-col md:flex-row items-center gap-4">
            <div className="w-full md:w-auto flex-1 relative">
              <MaterialIcon icon="search" className="absolute right-3 top-3 text-secondary" />
              <input type="text" placeholder="البحث عن اسم المورد أو الهاتف..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="w-full pr-10 py-3 bg-surface rounded-lg border-outline-variant/60 focus:border-primary focus:ring-primary/10 text-sm" />
            </div>
            <button onClick={handleSearch} className="w-full md:w-auto px-6 py-3 bg-surface-container-highest text-on-surface font-semibold rounded-lg hover:bg-surface-container-high transition-colors text-sm">
              بحث
            </button>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-surface-container-low/50 border-b border-outline-variant/60">
                    <th className="px-6 py-5 font-bold text-sm text-secondary">المورد</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">جهة الاتصال</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">الهاتف</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">الفرع</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">نسبة العمولة</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">المنتجات</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary text-center">الحالة</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/30">
                  {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 8 }).map((__, j) => (
                          <td key={j} className="px-6 py-6"><div className="skeleton-cell h-4 w-16" /></td>
                        ))}
                      </tr>
                    ))
                  ) : vendors.length === 0 ? (
                    <tr><td colSpan={8}>
                      <div className="empty-state py-8">
                        <MaterialIcon icon="person_off" className="text-4xl text-on-surface-variant/40" />
                        <div className="empty-state-text">لا يوجد موردون</div>
                      </div>
                    </td></tr>
                  ) : (
                    vendors.map((v) => (
                      <tr key={v.id} className="hover:bg-surface-container-low/30 transition-colors">
                        <td className="px-6 py-6">
                          <Link href={`/dashboard/vendors/${v.id}`} className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-tertiary-fixed-dim flex items-center justify-center text-on-tertiary-fixed">
                              <MaterialIcon icon="store" />
                            </div>
                            <div>
                              <div className="font-bold text-on-surface">{v.companyName}</div>
                              <div className="text-xs text-secondary">{v.email || "-"}</div>
                            </div>
                          </Link>
                        </td>
                        <td className="px-6 py-6 text-sm">{v.contactName}</td>
                        <td className="px-6 py-6 text-sm font-label" dir="ltr">{v.phone}</td>
                        <td className="px-6 py-6 text-sm">{v.branch?.name || "-"}</td>
                        <td className="px-6 py-6 text-sm font-label">{v.commissionPct}%</td>
                        <td className="px-6 py-6 text-sm">{v._count?.products || 0}</td>
                        <td className="px-6 py-6 text-center">
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={v.isActive} onChange={() => toggleActive(v.id, v.isActive)} className="sr-only peer" />
                            <div className="w-11 h-6 bg-outline-variant rounded-full peer peer-checked:after:-translate-x-full rtl:peer-checked:after:translate-x-full peer-checked:after:border-surface-container-lowest after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-surface-container-lowest after:border-outline-variant after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                          </label>
                        </td>
                        <td className="px-6 py-6 text-left">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openEdit(v)}
                              className="p-2 hover:bg-surface-container-high rounded-lg transition-all text-secondary" title="تعديل">
                              <MaterialIcon icon="edit" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-6 py-4 bg-surface-container-low/30 border-t border-outline-variant/60 flex items-center justify-between">
              <p className="text-xs text-secondary">عرض {vendors.length} من أصل {totalPages * 20 || vendors.length} مورداً</p>
              <div className="flex items-center gap-1">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded hover:bg-surface-container-high text-secondary disabled:opacity-50">
                  <MaterialIcon icon="chevron_right" />
                </button>
                {Array.from({ length: Math.min(totalPages, 3) }).map((_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 rounded text-xs font-bold ${page === i + 1 ? "bg-primary text-on-primary" : "hover:bg-surface-container-high text-secondary"}`}>
                    {i + 1}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded hover:bg-surface-container-high text-secondary disabled:opacity-50">
                  <MaterialIcon icon="chevron_left" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      <Modal open={showForm} onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "تعديل مورد" : "إضافة مورد جديد"}
        submitLabel={editingId ? "تحديث" : "إنشاء"} onSubmit={() => handleSubmit()}>
        <div className="space-y-4">
          <div className="form-grid-2">
            <FormInput
              label="اسم الشركة *"
              value={form.companyName}
              onChange={(value) => setForm({ ...form, companyName: value })}
              required
            />
            <FormInput
              label="جهة الاتصال *"
              value={form.contactName}
              onChange={(value) => setForm({ ...form, contactName: value })}
              required
            />
          </div>
          <div className="form-grid-2">
            <FormInput
              label="رقم الهاتف *"
              value={form.phone}
              onChange={(value) => setForm({ ...form, phone: value })}
              required
            />
            <FormInput
              label="البريد الإلكتروني"
              value={form.email}
              onChange={(value) => setForm({ ...form, email: value })}
            />
          </div>
          <div className="form-grid-2">
            <FormInput
              label="نسبة العمولة (%)"
              value={form.commissionPct}
              onChange={(value) => setForm({ ...form, commissionPct: value })}
              type="number"
            />
            <div className="form-group">
              <label className="form-label">الفرع التابع له</label>
              <select
                value={form.branchId}
                onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                className="w-full py-3 px-4 bg-surface rounded-lg border border-outline-variant/60 focus:border-primary focus:ring-primary/10 text-sm appearance-none"
              >
                <option value="">بدون فرع</option>
                {branches.map((b: any) => (
                  <option key={b.id} value={String(b.id)}>{b.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
