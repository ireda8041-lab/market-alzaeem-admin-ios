"use client";
import Modal from "@/components/dashboard/Modal"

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
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import FormInput from "@/components/dashboard/form/FormInput";

const ASSIGNABLE_ROLES = ["MANAGER", "BRANCH_MANAGER", "INVENTORY_MANAGER", "DELIVERY_MANAGER", "DELIVERY_AGENT", "SALES_REP"];

export default function BranchesPage() {
  const { addToast } = useToast();
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", address: "", city: "", isActive: true });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [assignBranch, setAssignBranch] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [savingAssign, setSavingAssign] = useState(false);

  useEffect(() => { fetchBranches(); }, [page]);

  async function fetchBranches() {
    setLoading(true);
    try {
      const res = await authFetch(`/api/admin/branches?page=${page}&limit=20`);
      const data = await res.json();
      if (data.success) { setBranches(data.data.branches); setTotalPages(data.data.pagination?.totalPages || 1); }
    } catch { addToast("فشل تحميل الفروع", "error"); }
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await authFetch("/api/admin/branches", {
          method: "PATCH",
          body: JSON.stringify({ id: editingId, ...form }),
        });
      } else {
        await authFetch("/api/admin/branches", {
          method: "POST",
          body: JSON.stringify(form),
        });
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ name: "", phone: "", address: "", city: "", isActive: true });
      addToast(editingId ? "تم التحديث" : "تم الإنشاء", "success");
      fetchBranches();
    } catch { addToast("فشل الحفظ", "error"); }
  }

  function handleSearch() {
    setPage(1);
    fetchBranches();
  }

  async function deleteBranch(id: number) {
    setConfirmDelete(id);
  }

  async function confirmDeleteBranch() {
    if (!confirmDelete) return;
    try {
      await authFetch(`/api/admin/branches?id=${confirmDelete}`, { method: "DELETE" });
      addToast("تم الحذف", "success");
      fetchBranches();
    } catch { addToast("فشل الحذف", "error"); }
    setConfirmDelete(null);
  }

  async function openAssignModal(branch: any) {
    setAssignBranch(branch);
    setLoadingUsers(true);
    try {
      const res = await authFetch("/api/admin/users");
      const data = await res.json();
      const allUsers: any[] = data.success ? (data.data?.users || data.data || []) : [];
      const filtered = allUsers.filter((u: any) => ASSIGNABLE_ROLES.includes(u.role));
      setUsers(filtered);
      setSelectedUserIds(filtered.filter((u: any) => u.branchId === branch.id).map((u: any) => u.id));
    } catch { addToast("فشل تحميل المستخدمين", "error"); }
    setLoadingUsers(false);
  }

  function toggleUser(userId: number) {
    setSelectedUserIds(prev => prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]);
  }

  async function handleAssignSave() {
    if (!assignBranch) return;
    setSavingAssign(true);
    try {
      const res = await authFetch(`/api/admin/branches/${assignBranch.id}`, {
        method: "PATCH",
        body: JSON.stringify({ userIds: selectedUserIds }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم تحديث المستخدمين", "success");
        setAssignBranch(null);
        fetchBranches();
      } else {
        addToast(data.message || "فشل الحفظ", "error");
      }
    } catch { addToast("فشل الحفظ", "error"); }
    setSavingAssign(false);
  }

  const activeBranches = branches.filter(b => b.isActive).length;

  return (
    <div className="space-y-6" dir="rtl">
      <div>
        <nav className="flex items-center gap-2 text-sm text-on-surface-variant mb-2">
          <span>النظام</span>
          <MaterialIcon icon="chevron_left" className="text-xs" />
          <span className="text-primary font-medium">الفروع</span>
        </nav>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h1 className="text-4xl font-headline font-bold text-on-surface tracking-tight">إدارة الفروع</h1>
          <p className="text-on-surface-variant mt-2 max-w-md">إدارة المواقع الجغرافية، الطواقم، وحالة المخزون لجميع فروع سوق الزعيم.</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ name: "", phone: "", address: "", city: "", isActive: true }); }}
          className="flex items-center gap-2 bg-primary text-on-primary px-6 py-3 rounded-lg font-bold shadow-sm hover:opacity-90 transition-all active:scale-95">
          <MaterialIcon icon="add_location" />
          <span>إضافة فرع جديد</span>
        </button>
      </div>

      {loading && branches.length === 0 ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-3 card p-6"><div className="skeleton h-12 w-full" /></div>
            <div className="card p-6"><div className="skeleton h-12 w-full" /></div>
          </div>
          <div className="table-wrap">{[1, 2, 3].map(r => <div key={r} className="skeleton h-12 w-full my-2" />)}</div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-3 bg-surface-container-low rounded-xl p-6 border border-outline-variant/40 flex flex-col md:flex-row items-center gap-4">
              <div className="w-full md:w-auto flex-1 relative">
                <MaterialIcon icon="search" className="absolute right-3 top-3 text-secondary" />
                <input type="text" placeholder="البحث عن اسم الفرع أو الهاتف..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-full pr-10 py-3 bg-surface rounded-lg border-outline-variant/60 focus:border-primary focus:ring-primary/10 text-sm" />
              </div>
              <div className="w-full md:w-48">
                <select className="w-full py-3 bg-surface rounded-lg border-outline-variant/60 focus:border-primary focus:ring-primary/10 text-sm appearance-none pr-4">
                  <option value="">كل المدن</option>
                  {[...new Set(branches.map(b => b.city).filter(Boolean))].map(city => (
                    <option key={city} value={city}>{city}</option>
                  ))}
                </select>
              </div>
              <div className="w-full md:w-auto">
                <button onClick={handleSearch} className="w-full md:w-auto px-6 py-3 bg-surface-container-highest text-on-surface font-semibold rounded-lg hover:bg-surface-container-high transition-colors text-sm">
                  تصفية النتائج
                </button>
              </div>
            </div>
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 flex flex-col justify-center">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-primary">إجمالي الفروع النشطة</span>
                <MaterialIcon icon="trending_up" className="text-primary" />
              </div>
              <div className="text-3xl font-headline font-bold text-on-surface">{activeBranches} فرع</div>
              <div className="text-xs text-on-surface-variant mt-1">+{activeBranches} فروع نشطة</div>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-right">
                <thead>
                  <tr className="bg-surface-container-low/50 border-b border-outline-variant/60">
                    <th className="px-6 py-5 font-bold text-sm text-secondary">اسم الفرع</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">المدينة</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">الهاتف</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">عدد المستخدمين</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">إجمالي الطلبات</th>
                    <th className="px-6 py-5 font-bold text-sm text-secondary">حالة المخزون</th>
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
                  ) : branches.length === 0 ? (
                    <tr><td colSpan={8}>
                      <div className="empty-state py-8">
                        <MaterialIcon icon="store" className="text-4xl text-on-surface-variant/40" />
                        <div className="empty-state-text">لا توجد فروع</div>
                      </div>
                    </td></tr>
                  ) : (
                    branches.map((b) => (
                      <tr key={b.id} className="hover:bg-surface-container-low/30 transition-colors">
                        <td className="px-6 py-6">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary-fixed-dim flex items-center justify-center text-on-primary-fixed">
                              <MaterialIcon icon="store" />
                            </div>
                            <div>
                              <div className="font-bold text-on-surface">{b.name}</div>
                              <div className="text-xs text-secondary">الرمز: {b.code || `BR-${b.id}`}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-6 text-sm">{b.city || "-"}</td>
                        <td className="px-6 py-6 text-sm font-label" dir="ltr">{b.phone || "-"}</td>
                        <td className="px-6 py-6 text-sm">
                          <div className="flex items-center gap-2">
                            <MaterialIcon icon="person" className="text-sm text-secondary" />
                            <span>{(b._count?.users || 0).toLocaleString("ar-EG")} موظف</span>
                          </div>
                        </td>
                        <td className="px-6 py-6 text-sm font-label">{(b._count?.orders || 0).toLocaleString("ar-EG")}</td>
                        <td className="px-6 py-6">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium ${
                            (b._count?.inventory || 0) > 100 ? "bg-green-100 text-green-700" :
                            (b._count?.inventory || 0) > 10 ? "bg-tertiary-fixed text-tertiary" :
                            "bg-error-container text-error"
                          }`}>
                            {(b._count?.inventory || 0) > 100 ? "مكتمل" : (b._count?.inventory || 0) > 10 ? "نقص جزئي" : "نقص حاد"}
                          </span>
                        </td>
                        <td className="px-6 py-6 text-center">
                          <label className="relative inline-flex items-center cursor-pointer">
                            <input type="checkbox" checked={b.isActive} onChange={() => {}} className="sr-only peer" />
                            <div className="w-11 h-6 bg-outline-variant rounded-full peer peer-checked:after:-translate-x-full rtl:peer-checked:after:translate-x-full peer-checked:after:border-surface-container-lowest after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-surface-container-lowest after:border-outline-variant after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
                          </label>
                        </td>
                        <td className="px-6 py-6 text-left">
                          <div className="flex items-center justify-end gap-2">
                            <button onClick={() => openAssignModal(b)} className="p-2 hover:bg-surface-container-high rounded-lg transition-all text-secondary" title="تعيين مستخدمين">
                              <MaterialIcon icon="group_add" />
                            </button>
                            <button onClick={() => { setEditingId(b.id); setForm({ name: b.name, phone: b.phone || "", address: b.address || "", city: b.city || "", isActive: b.isActive }); setShowForm(true); }}
                              className="p-2 hover:bg-surface-container-high rounded-lg transition-all text-secondary" title="تعديل">
                              <MaterialIcon icon="more_vert" />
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
              <p className="text-xs text-secondary">عرض {branches.length} من أصل {totalPages * 20 || branches.length} فرعاً</p>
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

      {showForm && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditingId(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingId ? "تعديل فرع" : "إضافة فرع"}</h3>
              <button onClick={() => { setShowForm(false); setEditingId(null); }} className="btn btn-ghost btn-sm">
                <MaterialIcon icon="close" />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body space-y-4">
                <div className="form-grid-2">
                  <div className="form-group">
                    <FormInput
                      label="الاسم *"
                      value={form.name}
                      onChange={(value) => setForm({ ...form, name: value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <FormInput
                      label="الهاتف"
                      value={form.phone}
                      onChange={(value) => setForm({ ...form, phone: value })}
                    />
                  </div>
                </div>
                <div className="form-group">
                  <FormInput
                    label="العنوان"
                    value={form.address}
                    onChange={(value) => setForm({ ...form, address: value })}
                  />
                </div>
                <div className="form-group">
                  <FormInput
                    label="المدينة"
                    value={form.city}
                    onChange={(value) => setForm({ ...form, city: value })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowForm(false); setEditingId(null); }} className="btn btn-secondary">إلغاء</button>
                <button type="submit" className="btn btn-primary">{editingId ? "تحديث" : "إنشاء"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal open={confirmDelete !== null} title="حذف فرع" message="هل أنت متأكد من حذف هذا الفرع؟" danger confirmLabel="حذف" onConfirm={confirmDeleteBranch} onCancel={() => setConfirmDelete(null)} />

      <Modal open={assignBranch !== null} onClose={() => setAssignBranch(null)} title={`تعيين مستخدمين - ${assignBranch?.name || ""}`} size="lg" submitLabel="حفظ" onSubmit={handleAssignSave} loading={savingAssign}>
        {loadingUsers ? (
          <div className="text-center py-8 text-on-surface-variant">جاري تحميل المستخدمين...</div>
        ) : users.length === 0 ? (
          <div className="text-center py-8 text-on-surface-variant">
            <MaterialIcon icon="group_off" className="text-4xl text-on-surface-variant/40 mb-2" />
            <p>لا يوجد مستخدمون قابلون للتعيين</p>
          </div>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {users.map((u) => (
              <label key={u.id} className="flex items-center gap-3 p-2 rounded hover:bg-surface-container-low cursor-pointer">
                <input type="checkbox" checked={selectedUserIds.includes(u.id)} onChange={() => toggleUser(u.id)} className="w-4 h-4 rounded border-outline-variant" />
                <div className="flex-1">
                  <div className="font-medium text-sm">{u.name || u.email || `مستخدم #${u.id}`}</div>
                  <div className="text-xs text-on-surface-variant">{u.email} {u.role ? `- ${u.role}` : ""}</div>
                </div>
              </label>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
