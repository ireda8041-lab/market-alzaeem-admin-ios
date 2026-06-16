"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";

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

const PAGE_SIZE = 20;

export default function CustomersPage() {
  const { addToast } = useToast();
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [convertingId, setConvertingId] = useState<number | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [createForm, setCreateForm] = useState({ name: "", phone: "", email: "", password: "", address: "", city: "" });
  const [creating, setCreating] = useState(false);

  useEffect(() => { fetchCustomers(); }, [page, typeFilter, statusFilter]);

  async function fetchCustomers() {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page), limit: String(PAGE_SIZE),
      role: typeFilter === "ALL" ? "CUSTOMER,B2B_CUSTOMER" : typeFilter,
    });
    if (search) params.set("search", search);
    if (statusFilter !== "ALL") params.set("isActive", statusFilter === "ACTIVE" ? "true" : "false");
    const res = await authFetch(`/api/admin/users?${params}`);
    const data = await res.json();
    if (data.success) {
      setCustomers(data.data.users);
      setTotalPages(data.data.pagination?.totalPages || 1);
    }
    setLoading(false);
  }

  function handleSearch() {
    setPage(1);
    fetchCustomers();
  }

  async function convertToB2B(userId: number) {
    setConvertingId(userId);
    try {
      const res = await authFetch("/api/admin/users", {
        method: "PATCH",
        body: JSON.stringify({ id: userId, role: "B2B_CUSTOMER", customerType: "B2B" }),
      });
      if (res.ok) {
        setCustomers((prev) =>
          prev.map((c) =>
            c.id === userId ? { ...c, role: "B2B_CUSTOMER", customerType: "B2B" } : c
          )
        );
      }
    } catch (e) { console.error("Dashboard error:", e); }
    setConvertingId(null);
  }

  async function deleteCustomer(userId: number) {
    await authFetch("/api/admin/users", {
      method: "DELETE",
      body: JSON.stringify({ id: userId }),
    });
    setCustomers((prev) => prev.filter((c) => c.id !== userId));
    setDeleteConfirm(null);
  }

  const totalSpentSum = customers.reduce((s, c) => s + (c.totalSpent || 0), 0);
  const avgOrderValue = customers.length > 0 ? totalSpentSum / customers.reduce((s, c) => s + (c._count?.orders || 0), 1) : 0;

  return (
    <div className="space-y-6" dir="rtl">
      {loading && customers.length === 0 ? (
        <div className="space-y-6">
          <div className="flex items-end justify-between">
            <div className="skeleton h-8 w-48" />
            <div className="skeleton h-10 w-32" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2 card p-6"><div className="skeleton h-12 w-full" /></div>
            <div className="card p-6"><div className="skeleton h-12 w-full" /></div>
            <div className="card p-6"><div className="skeleton h-12 w-full" /></div>
          </div>
          <div className="table-wrap">{[1, 2, 3].map(r => <div key={r} className="skeleton h-12 w-full my-2" />)}</div>
        </div>
      ) : (
        <>
          <div className="flex items-end justify-between">
            <div className="space-y-1">
              <h3 className="font-headline text-4xl font-bold text-on-surface">العملاء</h3>
              <p className="text-on-surface-variant font-medium">إدارة وتحليل بيانات قاعدة عملاء سوق الزعيم</p>
            </div>
            <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-6 py-3 bg-surface-container-high text-on-surface font-bold rounded-xl border border-outline-variant hover:bg-surface-container-highest transition-all group shadow-sm">
              <MaterialIcon icon="person_add" className="text-primary" />
              <span>إضافة عميل</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
            <div className="lg:col-span-2 bg-surface-container-low p-6 rounded-2xl border border-outline-variant/40 space-y-4">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/60 px-1">البحث السريع</label>
              <div className="relative">
                <input type="text" placeholder="ابحث بالاسم، البريد الإلكتروني أو رقم الهاتف..." value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-full bg-surface border-outline-variant/60 rounded-xl px-12 py-3.5 focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all text-sm" />
                <MaterialIcon icon="person_search" className="absolute right-4 top-1/2 -translate-y-1/2 text-primary" />
              </div>
            </div>
            <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/40 space-y-4">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/60 px-1">نوع العميل</label>
              <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }}
                className="w-full bg-surface border-outline-variant/60 rounded-xl px-4 py-3.5 focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all text-sm appearance-none">
                <option value="ALL">الكل</option>
                <option value="CUSTOMER">B2C (أفراد)</option>
                <option value="B2B_CUSTOMER">B2B (شركات)</option>
              </select>
            </div>
            <div className="bg-surface-container-low p-6 rounded-2xl border border-outline-variant/40 space-y-4">
              <label className="text-xs font-bold uppercase tracking-wider text-on-surface-variant/60 px-1">حالة الحساب</label>
              <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                className="w-full bg-surface border-outline-variant/60 rounded-xl px-4 py-3.5 focus:border-primary focus:ring-4 focus:ring-primary/5 transition-all text-sm appearance-none">
                <option value="ALL">جميع الحالات</option>
                <option value="ACTIVE">نشط</option>
                <option value="INACTIVE">غير نشط</option>
              </select>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-3xl border border-outline-variant/40 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead>
                  <tr className="border-b border-outline-variant/40 bg-surface-container-low/50">
                    <th className="px-6 py-5 text-sm font-bold text-on-surface-variant">العميل</th>
                    <th className="px-6 py-5 text-sm font-bold text-on-surface-variant">رقم الهاتف</th>
                    <th className="px-6 py-5 text-sm font-bold text-on-surface-variant text-center">النوع</th>
                    <th className="px-6 py-5 text-sm font-bold text-on-surface-variant text-center">الطلبات</th>
                    <th className="px-6 py-5 text-sm font-bold text-on-surface-variant">إجمالي الإنفاق</th>
                    <th className="px-6 py-5 text-sm font-bold text-on-surface-variant">آخر طلب</th>
                    <th className="px-6 py-5 text-sm font-bold text-on-surface-variant">الحالة</th>
                    <th className="px-6 py-5 text-sm font-bold text-on-surface-variant text-left">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 8 }).map((__, j) => (
                          <td key={j} className="px-6 py-5"><div className="skeleton-cell h-4 w-16" /></td>
                        ))}
                      </tr>
                    ))
                  ) : customers.length === 0 ? (
                    <tr><td colSpan={8}>
                      <div className="empty-state py-8">
                        <MaterialIcon icon="group_off" className="text-4xl text-on-surface-variant/40" />
                        <div className="empty-state-text">لا يوجد عملاء</div>
                      </div>
                    </td></tr>
                  ) : (
                    customers.map((row: any) => {
                      const initial = (row.name || "?").charAt(0);
                      const bgColor = row.customerType === "B2B" ? "bg-tertiary/10 text-tertiary" : "bg-primary/10 text-primary";
                      const isActive = row.isActive !== false;
                      return (
                        <tr key={row.id} className="hover:bg-surface-container-low/30 transition-colors group">
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className={`w-10 h-10 rounded-full ${bgColor} flex items-center justify-center font-bold`}>{initial}</div>
                              <div>
                                <p className="font-bold text-on-surface">{row.name}</p>
                                <p className="text-xs text-on-surface-variant">{row.email || "-"}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-sm tabular-nums">{row.phone || "-"}</td>
                          <td className="px-6 py-5 text-center">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${row.customerType === "B2B" ? "bg-primary text-on-primary" : "bg-secondary-container text-on-secondary-container"}`}>
                              {row.customerType === "B2B" ? "B2B" : "B2C"}
                            </span>
                          </td>
                          <td className="px-6 py-5 text-center font-medium">{row._count?.orders || 0}</td>
                          <td className="px-6 py-5 font-bold text-primary tabular-nums">{(row.totalSpent || 0).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="px-6 py-5 text-sm text-on-surface-variant">{row.lastOrderDate ? new Date(row.lastOrderDate).toLocaleDateString("ar-EG") : "-"}</td>
                          <td className="px-6 py-5">
                            <span className={`flex items-center gap-1.5 text-xs font-bold ${isActive ? "text-emerald-600" : "text-on-surface-variant/60"}`}>
                              <span className={`w-2 h-2 rounded-full ${isActive ? "bg-emerald-600 animate-pulse" : "bg-on-surface-variant/40"}`}></span>
                              {isActive ? "نشط" : "غير نشط"}
                            </span>
                          </td>
                          <td className="px-6 py-5 text-left">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Link href={`/dashboard/customers/${row.id}`} className="p-2 hover:bg-primary/10 text-primary rounded-lg transition-colors" title="عرض الملف">
                                <MaterialIcon icon="visibility" />
                              </Link>
                              {row.role === "CUSTOMER" && (
                                <button onClick={() => convertToB2B(row.id)} disabled={convertingId === row.id}
                                  className="p-2 hover:bg-tertiary/10 text-tertiary rounded-lg transition-colors" title="تحويل لـ B2B">
                                  <MaterialIcon icon="business_center" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-6 border-t border-outline-variant/40 bg-surface-container-low/30 flex justify-between items-center">
              <p className="text-sm text-on-surface-variant">عرض <span className="font-bold text-on-surface">1-{customers.length}</span> من أصل <span className="font-bold text-on-surface">{totalPages * PAGE_SIZE || customers.length}</span> عميل</p>
              <div className="flex gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-50">
                  <MaterialIcon icon="chevron_right" />
                </button>
                {Array.from({ length: Math.min(totalPages, 3) }).map((_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)}
                    className={`w-10 h-10 rounded-lg font-bold shadow-sm ${page === i + 1 ? "bg-primary text-on-primary" : "border border-outline-variant hover:bg-surface-container-high transition-colors"}`}>
                    {i + 1}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-50">
                  <MaterialIcon icon="chevron_left" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
            <div className="bg-primary/5 p-6 rounded-3xl border border-primary/10 relative overflow-hidden group">
              <div className="relative z-10">
                <p className="text-primary text-sm font-bold mb-1">النمو الشهري</p>
                <h4 className="text-3xl font-headline font-bold text-on-surface">+12.5%</h4>
                <p className="text-xs text-on-surface-variant mt-2">زيادة في عدد العملاء الجدد مقارنة بالشهر السابق</p>
              </div>
              <MaterialIcon icon="trending_up" className="absolute -bottom-4 -left-4 text-primary/10 text-8xl transition-transform group-hover:scale-110" />
            </div>
            <div className="bg-surface-container-high p-6 rounded-3xl border border-outline-variant/40 relative overflow-hidden group">
              <div className="relative z-10">
                <p className="text-on-surface-variant text-sm font-bold mb-1">متوسط قيمة الطلب</p>
                <h4 className="text-3xl font-headline font-bold text-on-surface">{avgOrderValue.toLocaleString("ar-EG", { minimumFractionDigits: 0 })} ج.م</h4>
                <p className="text-xs text-on-surface-variant mt-2">تحسن بنسبة 5% في متوسط سلة المشتريات</p>
              </div>
              <MaterialIcon icon="payments" className="absolute -bottom-4 -left-4 text-on-surface-variant/5 text-8xl transition-transform group-hover:scale-110" />
            </div>
            <div className="bg-surface-container-high p-6 rounded-3xl border border-outline-variant/40 relative overflow-hidden group">
              <div className="relative z-10">
                <p className="text-on-surface-variant text-sm font-bold mb-1">نسبة الولاء</p>
                <h4 className="text-3xl font-headline font-bold text-on-surface">68%</h4>
                <p className="text-xs text-on-surface-variant mt-2">عملاء قاموا بأكثر من عملية شراء واحدة</p>
              </div>
              <MaterialIcon icon="loyalty" className="absolute -bottom-4 -left-4 text-on-surface-variant/5 text-8xl transition-transform group-hover:scale-110" />
            </div>
          </div>
        </>
      )}

      {showCreate && (
        <div className="modal-overlay" onClick={() => { setShowCreate(false); setCreateForm({ name: "", phone: "", email: "", password: "", address: "", city: "" }); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">إضافة عميل جديد</h3>
              <button onClick={() => { setShowCreate(false); setCreateForm({ name: "", phone: "", email: "", password: "", address: "", city: "" }); }} className="btn btn-ghost btn-sm"><MaterialIcon icon="close" /></button>
            </div>
            <form onSubmit={async (e) => {
              e.preventDefault();
              if (!createForm.password || createForm.password.length < 6) {
                addToast("كلمة السر يجب أن تكون 6 أحرف على الأقل", "error");
                setCreating(false);
                return;
              }
              setCreating(true);
              try {
                await authFetch("/api/admin/users", {
                  method: "POST",
                  body: JSON.stringify({
                    ...createForm, role: "CUSTOMER", customerType: "B2C",
                  }),
                });
                setShowCreate(false);
                setCreateForm({ name: "", phone: "", email: "", password: "", address: "", city: "" });
                fetchCustomers();
              } catch (e) { console.error("Dashboard error:", e); }
              setCreating(false);
            }}>
              <div className="modal-body space-y-4">
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">الاسم *</label>
                    <input required value={createForm.name} onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">رقم الهاتف *</label>
                    <input required value={createForm.phone} onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })} className="input" />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">البريد الإلكتروني</label>
                    <input type="email" value={createForm.email} onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">كلمة السر *</label>
                    <input type="password" required minLength={6} value={createForm.password} onChange={(e) => setCreateForm({ ...createForm, password: e.target.value })} className="input" />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">العنوان</label>
                    <input value={createForm.address} onChange={(e) => setCreateForm({ ...createForm, address: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">المدينة</label>
                    <input value={createForm.city} onChange={(e) => setCreateForm({ ...createForm, city: e.target.value })} className="input" />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowCreate(false); setCreateForm({ name: "", phone: "", email: "", password: "", address: "", city: "" }); }} className="btn btn-secondary">إلغاء</button>
                <button type="submit" disabled={creating} className="btn btn-primary">{creating ? "جاري الإنشاء..." : "إنشاء"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal modal-sm" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">حذف العميل</h3>
              <button onClick={() => setDeleteConfirm(null)} className="btn btn-ghost btn-sm"><MaterialIcon icon="close" /></button>
            </div>
            <div className="modal-body">
              <p style={{ color: "var(--on-surface-variant)" }}>هل أنت متأكد من حذف هذا العميل؟</p>
              <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>سيتم حذف العميل وجميع بياناته نهائياً.</p>
            </div>
            <div className="modal-footer">
              <button onClick={() => setDeleteConfirm(null)} className="btn btn-secondary">إلغاء</button>
              <button onClick={() => deleteCustomer(deleteConfirm)} className="btn btn-danger">حذف</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
