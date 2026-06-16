"use client";
import { MapPinIcon, XIcon } from "@/components/ui/icons"

import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { PageHeader } from "@/components/dashboard/PageHeader";

export default function DeliveryZonesPage() {
  const [zones, setZones] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({
    name: "", city: "", areas: "", deliveryFee: "0", minOrder: "0",
    estimatedDays: "", isActive: true, branchIds: [] as number[],
  });
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const { addToast } = useToast();

  useEffect(() => {
    fetchZones();
    authFetch("/api/admin/branches").then(r => r.json()).then(d => { if (d.success) setBranches(d.data.branches); }).catch(() => { addToast("حدث خطأ أثناء جلب الفروع", "error"); });
  }, []);

  async function fetchZones() {
    setLoading(true);
    try {
      const res = await authFetch("/api/admin/delivery-zones");
      const data = await res.json();
      if (data.success) setZones(data.data.zones);
    } catch {
      addToast("حدث خطأ أثناء جلب مناطق التوصيل", "error");
    }
    setLoading(false);
  }

  function resetForm() {
    setForm({ name: "", city: "", areas: "", deliveryFee: "0", minOrder: "0", estimatedDays: "", isActive: true, branchIds: [] });
    setEditing(null);
  }

  function editZone(z: any) {
    setEditing(z);
    setForm({
      name: z.name, city: z.city || "", areas: Array.isArray(z.areas) ? z.areas.join(", ") : "",
      deliveryFee: String(z.deliveryFee), minOrder: String(z.minOrder),
      estimatedDays: z.estimatedDays ? String(z.estimatedDays) : "", isActive: z.isActive,
      branchIds: z.branches?.map((b: any) => b.branchId) || [],
    });
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const areas = form.areas.split(",").map((a) => a.trim()).filter(Boolean);
    const payload = {
      name: form.name, city: form.city || null, areas,
      deliveryFee: parseFloat(form.deliveryFee), minOrder: parseFloat(form.minOrder),
      estimatedDays: form.estimatedDays ? parseInt(form.estimatedDays) : null,
      isActive: form.isActive, branchIds: form.branchIds,
    };

    try {
      if (editing) {
        await authFetch("/api/admin/delivery-zones", {
          method: "PATCH",
          body: JSON.stringify({ id: editing.id, ...payload }),
        });
        addToast("تم تحديث منطقة التوصيل بنجاح", "success");
      } else {
        await authFetch("/api/admin/delivery-zones", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        addToast("تم إنشاء منطقة التوصيل بنجاح", "success");
      }
      setShowForm(false);
      resetForm();
      fetchZones();
    } catch {
      addToast("حدث خطأ أثناء حفظ منطقة التوصيل", "error");
    }
  }

  async function deleteZone(id: number) {
    setConfirmDelete(null);
    try {
      await authFetch(`/api/admin/delivery-zones?id=${id}`, { method: "DELETE" });
      addToast("تم حذف منطقة التوصيل بنجاح", "success");
      fetchZones();
    } catch {
      addToast("حدث خطأ أثناء حذف منطقة التوصيل", "error");
    }
  }

  function toggleBranch(id: number) {
    setForm((prev) => ({
      ...prev,
      branchIds: prev.branchIds.includes(id)
        ? prev.branchIds.filter((b) => b !== id)
        : [...prev.branchIds, id],
    }));
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="page-header">
        <h2 className="page-title">مناطق التوصيل</h2>
        <button onClick={() => { resetForm(); setShowForm(true); }} className="btn btn-primary">
          إنشاء منطقة
        </button>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); resetForm(); }}>
          <div className="modal max-w-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editing ? "تعديل منطقة" : "منطقة جديدة"}</h3>
              <button onClick={() => { setShowForm(false); resetForm(); }} className="btn btn-ghost btn-sm"><XIcon size={24} className="inline-block align-middle" /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body space-y-4">
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">الاسم *</label>
                    <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">المدينة</label>
                    <input type="text" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="input" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">المناطق (مفصولة بفواصل)</label>
                  <input type="text" value={form.areas} onChange={(e) => setForm({ ...form, areas: e.target.value })} className="input" placeholder="المنطقة الأولى، المنطقة الثانية،..." />
                </div>
                <div className="form-grid-3">
                  <div className="form-group">
                    <label className="form-label">رسوم التوصيل (ج.م)</label>
                    <input type="number" step="0.01" value={form.deliveryFee} onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">الحد الأدنى للطلب (ج.م)</label>
                    <input type="number" step="0.01" value={form.minOrder} onChange={(e) => setForm({ ...form, minOrder: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">الأيام المقدرة</label>
                    <input type="number" value={form.estimatedDays} onChange={(e) => setForm({ ...form, estimatedDays: e.target.value })} className="input" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">الفروع</label>
                  <div className="flex flex-wrap gap-2 mt-1">
                    {branches.map((b) => (
                      <button key={b.id} type="button" onClick={() => toggleBranch(b.id)}
                        className={`px-3 py-1 rounded-full text-sm border transition-all ${form.branchIds.includes(b.id) ? "bg-primary-fixed border-primary text-primary font-medium" : "bg-surface-container-low border-outline-variant/60 text-on-surface-variant hover:border-primary/40"}`}>
                        {b.name}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="isActive" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="checkbox" />
                  <label htmlFor="isActive" className="text-sm text-on-surface">نشط</label>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowForm(false); resetForm(); }} className="btn btn-secondary">إلغاء</button>
                <button type="submit" className="btn btn-primary">{editing ? "تحديث" : "إنشاء"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="table-head">
              <tr>
                <th>الاسم</th>
                <th>المدينة</th>
                <th>المناطق</th>
                <th>الرسوم</th>
                <th>الحد الأدنى</th>
                <th>الفروع</th>
                <th>الطلبات</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 9 }).map((__, j) => (
                      <td key={j}><div className="skeleton-cell h-4 w-20" /></td>
                    ))}
                  </tr>
                ))
              ) : zones.length === 0 ? (
                <tr><td colSpan={9}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><MapPinIcon size={24} className="inline-block align-middle" /></div>
                    <div className="empty-state-text">لا توجد مناطق توصيل</div>
                  </div>
                </td></tr>
              ) : (
                zones.map((z) => (
                  <tr key={z.id}>
                    <td className="font-medium text-on-surface">{z.name}</td>
                    <td className="text-sm text-on-surface-variant">{z.city || "-"}</td>
                    <td className="text-sm text-on-surface-variant">{(z.areas || []).length.toLocaleString("ar-EG")} مناطق</td>
                    <td className="text-sm">{(z.deliveryFee ?? 0).toLocaleString("ar-EG")} ج.م</td>
                    <td className="text-sm">{(z.minOrder ?? 0).toLocaleString("ar-EG")} ج.م</td>
                    <td className="text-sm">{(z._count?.orders || 0).toLocaleString("ar-EG")}</td>
                    <td>
                      <span className={`badge ${z.isActive ? "badge-success" : "badge-danger"}`}>
                        {z.isActive ? "نشط" : "غير نشط"}
                      </span>
                    </td>
                    <td>
                      <div className="flex gap-2">
                        <button onClick={() => editZone(z)} className="btn btn-ghost btn-sm">تعديل</button>
                        <button onClick={() => setConfirmDelete(z.id)} className="btn btn-danger btn-sm">حذف</button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmModal
        open={confirmDelete !== null}
        title="حذف منطقة التوصيل"
        message="حذف منطقة التوصيل هذه؟"
        danger
        confirmLabel="حذف"
        onConfirm={() => deleteZone(confirmDelete!)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
