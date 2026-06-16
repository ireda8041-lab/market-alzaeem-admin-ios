"use client";
import { XIcon } from "@/components/ui/icons"

import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth-client";
import ImageUpload from "@/components/dashboard/ImageUpload";
import { DashboardImage } from "@/components/dashboard/DashboardImage";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";


export default function CategoriesPage() {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", slug: "", description: "", imageUrl: "", sortOrder: 0, isActive: true });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<any | null>(null);
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);
  const { addToast } = useToast();

  useEffect(() => { fetchCategories(); }, [page, search, statusFilter]);

  async function fetchCategories() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
    if (search) params.set("search", search);
    if (statusFilter !== "ALL") params.set("isActive", statusFilter === "ACTIVE" ? "true" : "false");
    const res = await authFetch(`/api/admin/categories?${params}`);
      const data = await res.json();
      if (data.success) {
        setCategories(data.data.categories);
        setTotalPages(data.data.pagination?.totalPages || 1);
      }
    } catch {
      addToast("حدث خطأ أثناء جلب التصنيفات", "error");
    }
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (editingId) {
        await authFetch("/api/admin/categories", {
          method: "PATCH",
          body: JSON.stringify({ id: editingId, ...form }),
        });
        addToast("تم تحديث التصنيف بنجاح", "success");
      } else {
        await authFetch("/api/admin/categories", {
          method: "POST",
          body: JSON.stringify(form),
        });
        addToast("تم إنشاء التصنيف بنجاح", "success");
      }
      setShowForm(false);
      setEditingId(null);
      setForm({ name: "", slug: "", description: "", imageUrl: "", sortOrder: 0, isActive: true });
      fetchCategories();
    } catch {
      addToast("حدث خطأ أثناء حفظ التصنيف", "error");
    }
  }

  function startEdit(cat: any) {
    setEditingId(cat.id);
    setForm({ name: cat.name, slug: cat.slug, description: cat.description || "", imageUrl: cat.imageUrl || "", sortOrder: cat.sortOrder, isActive: cat.isActive });
    setShowForm(true);
  }

  async function toggleActive(cat: any) {
    setConfirmToggle(null);
    try {
      await authFetch("/api/admin/categories", {
        method: "PATCH",
        body: JSON.stringify({ id: cat.id, isActive: !cat.isActive }),
      });
      addToast("تم تغيير الحالة بنجاح", "success");
      fetchCategories();
    } catch {
      addToast("حدث خطأ أثناء تغيير الحالة", "error");
    }
  }

  async function deleteCategory(id: number) {
    setConfirmDelete(null);
    try {
      await authFetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
      addToast("تم حذف التصنيف بنجاح", "success");
      fetchCategories();
    } catch {
      addToast("حدث خطأ أثناء حذف التصنيف", "error");
    }
  }

  async function batchDelete() {
    setConfirmBatchDelete(false);
    try {
      const ids = categories.map(c => c.id);
      await authFetch("/api/admin/categories/batch", {
        method: "DELETE",
        body: JSON.stringify({ ids }),
      });
      addToast("تم حذف كل التصنيفات بنجاح", "success");
      fetchCategories();
    } catch {
      addToast("حدث خطأ أثناء حذف التصنيفات", "error");
    }
  }

  const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
    <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
  );

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">التصنيفات</h1>
          <p className="page-subtitle">إدارة وتصنيف المنتجات في سوق الزعيم بكل سهولة.</p>
        </div>
        <div className="flex gap-3">
          {categories.length > 0 && (
            <button onClick={() => setConfirmBatchDelete(true)} className="btn btn-danger btn-sm">
              <MaterialIcon icon="delete_sweep" />
              <span>حذف الكل</span>
            </button>
          )}
          <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ name: "", slug: "", description: "", imageUrl: "", sortOrder: 0, isActive: true }); }} className="btn btn-primary">
            <MaterialIcon icon="add_circle" />
            <span>إضافة تصنيف جديد</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-2">
        <div className="md:col-span-3 card p-5 flex flex-col md:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <MaterialIcon icon="search" className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant" />
            <input className="w-full input pr-12 py-3" placeholder="البحث عن تصنيف بالاسم أو الوصف..." type="text" value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <select className="select py-3 text-sm min-w-[140px]" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}>
              <option value="ALL">الحالة: الكل</option>
              <option value="ACTIVE">نشط</option>
              <option value="INACTIVE">غير نشط</option>
            </select>
            <button className="btn btn-secondary p-3">
              <MaterialIcon icon="filter_list" />
            </button>
          </div>
        </div>
        <div className="bg-primary-container/20 rounded-xl border border-primary/10 p-6 flex items-center justify-between">
          <div>
            <p className="text-xs text-primary font-bold uppercase tracking-wider mb-1">إجمالي التصنيفات</p>
            <p className="text-3xl font-headline font-bold text-on-primary-fixed-variant">{categories.length}</p>
          </div>
          <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
            <MaterialIcon icon="category" className="text-3xl" />
          </div>
        </div>
      </div>

      {showForm && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditingId(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingId ? "تعديل" : "إضافة"} تصنيف</h3>
              <button onClick={() => { setShowForm(false); setEditingId(null); }} className="btn btn-ghost btn-sm"><XIcon size={24} className="inline-block align-middle" /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body space-y-4">
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="block text-xs font-bold text-on-surface-variant mb-1.5">الاسم *</label>
                    <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="block text-xs font-bold text-on-surface-variant mb-1.5">الرابط المختصر</label>
                    <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="input" placeholder="بيتولّد تلقائي" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="block text-xs font-bold text-on-surface-variant mb-1.5">الوصف</label>
                  <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="textarea" rows={2} />
                </div>
                <div className="form-group">
                    <ImageUpload currentImage={form.imageUrl || null} onUpload={(url) => setForm(prev => ({ ...prev, imageUrl: url }))} label="صورة التصنيف" />
                  </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="block text-xs font-bold text-on-surface-variant mb-1.5">ترتيب الفرز</label>
                    <input type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: parseInt(e.target.value) || 0 })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="block text-xs font-bold text-on-surface-variant mb-1.5">الحالة</label>
                    <select value={form.isActive ? "active" : "inactive"} onChange={(e) => setForm({ ...form, isActive: e.target.value === "active" })} className="select">
                      <option value="active">نشط</option>
                      <option value="inactive">غير نشط</option>
                    </select>
                  </div>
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

      <div className="table-wrap">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-right border-collapse">
            <thead className="table-head">
              <tr>
                <th className="w-24">الصورة</th>
                <th>الاسم والرابط المختصر</th>
                <th>الوصف</th>
                <th className="text-center">المنتجات</th>
                <th className="text-center">الترتيب</th>
                <th className="text-center">الحالة</th>
                <th className="text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td><div className="skeleton h-14 w-14 rounded-lg" /></td>
                    {Array.from({ length: 6 }).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 w-3/4 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : categories.length === 0 ? (
                <tr><td colSpan={7}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><MaterialIcon icon="category" /></div>
                    <div className="empty-state-text">لا توجد تصنيفات</div>
                    <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ name: "", slug: "", description: "", imageUrl: "", sortOrder: 0, isActive: true }); }} className="btn btn-sm btn-primary empty-state-action">
                      <MaterialIcon icon="add_circle" />
                      <span>إضافة تصنيف</span>
                    </button>
                  </div>
                </td></tr>
              ) : (
                categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-surface-container/30 transition-colors group">
                    <td>
                      <DashboardImage src={cat.imageUrl} className="h-14 w-14 rounded-lg border border-outline-variant/40" icon="category" />
                    </td>
                    <td>
                      <div className="flex flex-col">
                        <span className="font-bold text-on-surface">{cat.name}</span>
                        <span className="text-xs text-on-surface-variant font-mono">/{cat.slug}</span>
                      </div>
                    </td>
                    <td>
                      <p className="text-sm text-on-surface-variant line-clamp-1 max-w-xs">{cat.description || "—"}</p>
                    </td>
                    <td className="text-center">
                      <span className="inline-flex items-center justify-center h-8 min-w-[3rem] px-3 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold">
                        {(cat._count?.products || 0).toLocaleString("ar-EG")}
                      </span>
                    </td>
                    <td className="text-center">
                      <span className="text-on-surface-variant text-sm">{cat.sortOrder}</span>
                    </td>
                    <td className="text-center">
                      <span className={`badge ${cat.isActive ? "badge-success" : "badge-danger"}`}>
                        {cat.isActive ? "نشط" : "غير نشط"}
                      </span>
                    </td>
                    <td className="text-left">
                      <div className="flex items-center justify-end gap-2 opacity-40 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => startEdit(cat)} className="p-2 hover:bg-primary/10 hover:text-primary rounded-lg transition-colors" title="تعديل">
                          <MaterialIcon icon="edit_note" className="text-xl" />
                        </button>
                        <button onClick={() => setConfirmToggle(cat)} className={`p-2 rounded-lg transition-colors ${cat.isActive ? 'hover:bg-warning-light hover:text-warning' : 'hover:bg-success-light hover:text-success'}`} title={cat.isActive ? "تعطيل" : "تفعيل"}>
                          <MaterialIcon icon={cat.isActive ? "visibility_off" : "visibility"} className="text-xl" />
                        </button>
                        <button onClick={() => setConfirmDelete(cat.id)} className="p-2 hover:bg-error/10 hover:text-error rounded-lg transition-colors" title="حذف">
                          <MaterialIcon icon="delete" className="text-xl text-error" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 bg-surface-container-low/30 flex items-center justify-between border-t border-outline-variant/30">
            <span className="text-sm text-on-surface-variant">عرض {categories.length} من أصل {totalPages} تصنيف</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1.5 rounded-lg border border-outline-variant/40 hover:bg-surface-container-high text-on-surface-variant text-sm disabled:opacity-30" style={page === 1 ? { opacity: 0.3, cursor: "not-allowed" } : {}}>
                <MaterialIcon icon="chevron_right" className="text-[18px]" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let p: number;
                if (totalPages <= 5) p = i + 1;
                else if (page <= 3) p = i + 1;
                else if (page >= totalPages - 2) p = totalPages - 4 + i;
                else p = page - 2 + i;
                return (
                  <button key={p} onClick={() => setPage(p)} className={`h-8 w-8 flex items-center justify-center rounded-lg text-sm font-bold ${page === p ? 'bg-primary text-on-primary' : 'hover:bg-surface-container-high text-on-surface-variant transition-colors'}`}>
                    {p.toLocaleString("ar-EG")}
                  </button>
                );
              })}
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1.5 rounded-lg border border-outline-variant/40 hover:bg-surface-container-high text-on-surface-variant text-sm disabled:opacity-30" style={page === totalPages ? { opacity: 0.3, cursor: "not-allowed" } : {}}>
                <MaterialIcon icon="chevron_left" className="text-[18px]" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
        <div className="flex gap-5 items-start p-6 rounded-2xl border border-outline-variant/40 bg-surface-container-low/40">
          <div className="h-10 w-10 flex-shrink-0 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <MaterialIcon icon="lightbulb" />
          </div>
          <div>
            <h4 className="font-bold text-on-surface mb-1">نصيحة للإدارة</h4>
            <p className="text-sm text-on-surface-variant leading-relaxed">استخدم الاسم اللطيف (Slug) بعناية لتحسين محركات البحث لموقعك. اجعله بسيطاً ومعبراً عن محتوى القسم.</p>
          </div>
        </div>
        <div className="flex gap-5 items-start p-6 rounded-2xl border border-outline-variant/40 bg-surface-container-low/40">
          <div className="h-10 w-10 flex-shrink-0 rounded-full bg-tertiary/10 text-tertiary flex items-center justify-center">
            <MaterialIcon icon="sort" />
          </div>
          <div>
            <h4 className="font-bold text-on-surface mb-1">ترتيب العرض</h4>
            <p className="text-sm text-on-surface-variant leading-relaxed">يمكنك التحكم في ظهور الأقسام في تطبيق العميل عن طريق تغيير &quot;ترتيب العرض&quot;. الأرقام الأصغر تظهر أولاً.</p>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmDelete !== null}
        title="حذف التصنيف"
        message="هل أنت متأكد من حذف هذا التصنيف؟"
        danger
        confirmLabel="حذف"
        onConfirm={() => deleteCategory(confirmDelete!)}
        onCancel={() => setConfirmDelete(null)}
      />

      <ConfirmModal
        open={confirmToggle !== null}
        title="تغيير الحالة"
        message={confirmToggle ? `هل أنت متأكد من ${confirmToggle.isActive ? 'تعطيل' : 'تفعيل'} "${confirmToggle.name}"؟` : ""}
        confirmLabel="تأكيد"
        onConfirm={() => { const cat = confirmToggle; setConfirmToggle(null); toggleActive(cat); }}
        onCancel={() => setConfirmToggle(null)}
      />

      <ConfirmModal
        open={confirmBatchDelete}
        title="حذف كل التصنيفات"
        message={(() => {
          const active = categories.filter(c => c._count?.products > 0);
          if (active.length > 0) return `${active.length} تصنيف يحتوي على منتجات. هل تريد المتابعة وحذفها أيضاً؟`;
          return "حذف كل التصنيفات؟";
        })()}
        danger
        confirmLabel="حذف الكل"
        onConfirm={batchDelete}
        onCancel={() => setConfirmBatchDelete(false)}
      />
    </div>
  );
}
