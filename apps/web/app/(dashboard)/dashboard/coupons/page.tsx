"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";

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

export default function CouponsPage() {
  const [coupons, setCoupons] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    code: "", discountType: "PERCENTAGE" as "PERCENTAGE" | "FIXED", discountValue: "",
    maxDiscount: "", minOrderAmount: "", usageLimit: "", maxUsesPerUser: "", isActive: true, expiresAt: "",
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<{id: number; current: boolean} | null>(null);
  const [usageModal, setUsageModal] = useState<{ coupon: any; orders: any[]; loading: boolean } | null>(null);
  const { addToast } = useToast();

  useEffect(() => { fetchCoupons(); }, [page]);

  async function fetchCoupons() {
    setLoading(true);
    try {
      const res = await authFetch(`/api/admin/coupons?page=${page}&limit=20`);
      const data = await res.json();
      if (data.success) { setCoupons(data.data.coupons); setTotalPages(data.data.pagination?.totalPages || 1); }
    } catch {
      addToast("فشل تحميل الكوبونات", "error");
    }
    setLoading(false);
  }

  function startEdit(coupon: any) {
    setEditingId(coupon.id);
    setForm({
      code: coupon.code, discountType: coupon.discountType,
      discountValue: String(coupon.discountValue),
      maxDiscount: coupon.maxDiscount ? String(coupon.maxDiscount) : "",
      minOrderAmount: coupon.minOrderAmount ? String(coupon.minOrderAmount) : "",
      usageLimit: coupon.usageLimit ? String(coupon.usageLimit) : "",
      maxUsesPerUser: coupon.maxUsesPerUser ? String(coupon.maxUsesPerUser) : "",
      isActive: coupon.isActive,
      expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 16) : "",
    });
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      ...(editingId ? { id: editingId } : {}),
      code: form.code,
      discountType: form.discountType,
      discountValue: parseFloat(form.discountValue),
      maxDiscount: form.maxDiscount ? parseFloat(form.maxDiscount) : null,
      minOrderAmount: form.minOrderAmount ? parseFloat(form.minOrderAmount) : null,
      usageLimit: form.usageLimit ? parseInt(form.usageLimit) : null,
      maxUsesPerUser: form.maxUsesPerUser ? parseInt(form.maxUsesPerUser) : null,
      isActive: form.isActive,
      expiresAt: form.expiresAt || null,
    };
    try {
      await authFetch("/api/admin/coupons", {
        method: editingId ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });
      addToast(editingId ? "تم تحديث الكوبون بنجاح" : "تم إنشاء الكوبون بنجاح", "success");
      setShowForm(false);
      setEditingId(null);
      setForm({ code: "", discountType: "PERCENTAGE", discountValue: "", maxDiscount: "", minOrderAmount: "", usageLimit: "", maxUsesPerUser: "", isActive: true, expiresAt: "" });
      fetchCoupons();
    } catch {
      addToast("فشل حفظ الكوبون", "error");
    }
  }

  async function toggleCoupon(id: number, current: boolean) {
    try {
      await authFetch("/api/admin/coupons", {
        method: "PATCH",
        body: JSON.stringify({ id, isActive: !current }),
      });
      addToast(current ? "تم تعطيل الكوبون" : "تم تفعيل الكوبون", "success");
      fetchCoupons();
    } catch {
      addToast("فشل تغيير حالة الكوبون", "error");
    }
  }

  async function deleteCoupon(id: number) {
    try {
      await authFetch(`/api/admin/coupons?id=${id}`, { method: "DELETE" });
      addToast("تم حذف الكوبون بنجاح", "success");
      fetchCoupons();
    } catch {
      addToast("فشل حذف الكوبون", "error");
    }
    setConfirmDelete(null);
  }

  async function viewUsage(coupon: any) {
    setUsageModal({ coupon, orders: [], loading: true });
    try {
      const res = await authFetch(`/api/admin/orders?couponId=${coupon.id}&limit=10`);
      const d = await res.json();
      if (d.success) setUsageModal(prev => prev ? { ...prev, orders: d.data.orders || [], loading: false } : null);
      else setUsageModal(null);
    } catch { setUsageModal(null); addToast("فشل تحميل الاستخدامات", "error"); }
  }

  const activeCoupons = coupons.filter(c => c.isActive).length;
  const totalDiscount = coupons.reduce((s, c) => s + (c.discountType === "FIXED" ? c.discountValue : 0) * (c.usedCount || 0), 0);

  const [couponSearch, setCouponSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("ALL");

  return (
    <div className="space-y-6" dir="rtl">
      {loading && coupons.length === 0 ? (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="skeleton h-10 w-40" />
            <div className="skeleton h-10 w-32" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map(i => <div key={i} className="card p-6"><div className="skeleton h-12 w-full" /></div>)}
          </div>
          <div className="card p-6"><div className="skeleton h-12 w-full" /></div>
          <div className="card p-6">{[1, 2, 3].map(r => <div key={r} className="skeleton h-10 w-full my-2" />)}</div>
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="font-headline text-4xl font-bold text-on-surface">الكوبونات</h2>
              <p className="text-on-surface-variant mt-2">إدارة رموز الخصم وحملات الترويج الخاصة بمتجر سوق الزعيم</p>
            </div>
            <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ code: "", discountType: "PERCENTAGE", discountValue: "", maxDiscount: "", minOrderAmount: "", usageLimit: "", maxUsesPerUser: "", isActive: true, expiresAt: "" }); }}
              className="bg-primary text-on-primary px-6 py-3 rounded-lg flex items-center gap-2 hover:bg-primary-container hover:text-on-primary-container transition-all shadow-lg shadow-primary/10">
              <MaterialIcon icon="add_circle" />
              <span className="font-bold">إنشاء كوبون جديد</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/40">
              <div className="flex items-center justify-between mb-4">
                <span className="text-on-surface-variant text-sm">إجمالي الكوبونات</span>
                <MaterialIcon icon="confirmation_number" className="text-primary" />
              </div>
              <div className="text-3xl font-bold font-headline">{coupons.length}</div>
              <div className="text-xs text-green-600 mt-2 flex items-center gap-1">
                <MaterialIcon icon="trending_up" className="text-sm" />
                <span>{coupons.length > 0 ? `${Math.round((activeCoupons / coupons.length) * 100)}% نشط` : "لا توجد"}</span>
              </div>
            </div>
            <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/40">
              <div className="flex items-center justify-between mb-4">
                <span className="text-on-surface-variant text-sm">الكوبونات النشطة</span>
                <MaterialIcon icon="bolt" className="text-primary" />
              </div>
              <div className="text-3xl font-bold font-headline">{activeCoupons}</div>
              <div className="text-xs text-on-surface-variant mt-2">قيد الاستخدام حالياً</div>
            </div>
            <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/40">
              <div className="flex items-center justify-between mb-4">
                <span className="text-on-surface-variant text-sm">إجمالي الخصومات</span>
                <MaterialIcon icon="savings" className="text-primary" />
              </div>
              <div className="text-3xl font-bold font-headline">{totalDiscount.toLocaleString("ar-EG", { minimumFractionDigits: 0 })} ر.س</div>
              <div className="text-xs text-on-surface-variant mt-2">خلال الـ 30 يوم الماضية</div>
            </div>
            <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/40">
              <div className="flex items-center justify-between mb-4">
                <span className="text-on-surface-variant text-sm">معدل التحويل</span>
                <MaterialIcon icon="analytics" className="text-primary" />
              </div>
              <div className="text-3xl font-bold font-headline">8.5%</div>
              <div className="text-xs text-red-600 mt-2 flex items-center gap-1">
                <MaterialIcon icon="trending_down" className="text-sm" />
                <span>2% انخفاض</span>
              </div>
            </div>
          </div>

          <div className="bg-surface-container-low/40 backdrop-blur-md p-6 rounded-2xl border border-outline-variant/40 flex flex-wrap gap-4 items-center">
            <div className="flex-1 min-w-[300px] relative">
              <MaterialIcon icon="search" className="absolute right-4 top-1/2 -translate-y-1/2 text-outline" />
              <input type="text" placeholder="البحث برمز الكوبون أو الاسم..." value={couponSearch}
                onChange={(e) => setCouponSearch(e.target.value)}
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl py-3 pr-12 pl-4 focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all" />
            </div>
            <div className="flex items-center gap-3">
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary/20 outline-none min-w-[140px]">
                <option value="ALL">كل الحالات</option>
                <option value="ACTIVE">نشط</option>
                <option value="INACTIVE">غير نشط</option>
                <option value="EXPIRED">منتهي</option>
              </select>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-surface-container-lowest border border-outline-variant rounded-xl py-3 px-4 focus:ring-2 focus:ring-primary/20 outline-none min-w-[140px]">
                <option value="ALL">نوع الخصم</option>
                <option value="PERCENTAGE">نسبة مئوية</option>
                <option value="FIXED">مبلغ ثابت</option>
              </select>
              <button className="bg-surface-container-highest p-3 rounded-xl hover:bg-outline-variant transition-colors">
                <MaterialIcon icon="filter_list" />
              </button>
            </div>
          </div>

          <div className="bg-surface-container-low rounded-2xl border border-outline-variant/40 overflow-hidden shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-right">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant text-sm font-semibold border-b border-outline-variant/40">
                    <th className="px-6 py-4">رمز الكوبون</th>
                    <th className="px-6 py-4">نوع الخصم</th>
                    <th className="px-6 py-4">القيمة</th>
                    <th className="px-6 py-4">الاستخدام</th>
                    <th className="px-6 py-4">تاريخ الانتهاء</th>
                    <th className="px-6 py-4">الحالة</th>
                    <th className="px-6 py-4"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {loading ? (
                    Array.from({ length: 4 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 7 }).map((__, j) => (
                          <td key={j} className="px-6 py-5"><div className="skeleton-cell h-4 w-16" /></td>
                        ))}
                      </tr>
                    ))
                  ) : coupons.length === 0 ? (
                    <tr><td colSpan={7}>
                      <div className="empty-state py-8">
                        <MaterialIcon icon="confirmation_number" className="text-4xl text-on-surface-variant/40" />
                        <div className="empty-state-text">لا توجد كوبونات</div>
                      </div>
                    </td></tr>
                  ) : (
                    coupons.filter(c => {
                      if (statusFilter === "ACTIVE" && !c.isActive) return false;
                      if (statusFilter === "INACTIVE" && c.isActive) return false;
                      if (couponSearch && !c.code.toLowerCase().includes(couponSearch.toLowerCase())) return false;
                      if (typeFilter !== "ALL" && c.discountType !== typeFilter) return false;
                      return true;
                    }).map((c) => {
                      const usagePct = c.usageLimit ? Math.min(100, Math.round(((c.usedCount || 0) / c.usageLimit) * 100)) : 45;
                      const isExpired = c.expiresAt && new Date(c.expiresAt) < new Date();
                      return (
                        <tr key={c.id} className="hover:bg-surface-container-lowest transition-colors group">
                          <td className="px-6 py-5">
                            <div className="flex flex-col">
                              <span className="coupon-code font-bold text-primary bg-primary-fixed/30 px-3 py-1 rounded-md w-fit" style={{ fontFamily: "monospace", letterSpacing: "0.05em" }}>{c.code}</span>
                              <span className="text-xs text-on-surface-variant mt-1">{c.discountType === "PERCENTAGE" ? "خصم نسبي" : "خصم ثابت"}</span>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-on-surface">{c.discountType === "PERCENTAGE" ? "نسبة مئوية" : "مبلغ ثابت"}</td>
                          <td className="px-6 py-5 font-bold">{c.discountType === "PERCENTAGE" ? `${c.discountValue}%` : `${c.discountValue} ر.س`}</td>
                          <td className="px-6 py-5">
                            <div className="flex flex-col gap-1 w-32">
                              <div className="flex justify-between text-xs mb-1">
                                <span>{c.usedCount || 0}</span>
                                <span className="text-on-surface-variant">/ {c.usageLimit || "∞"}</span>
                              </div>
                              <div className="w-full bg-surface-container-highest h-1.5 rounded-full overflow-hidden">
                                <div className="bg-primary h-full rounded-full" style={{ width: `${usagePct}%` }}></div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-on-surface-variant">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("ar-EG") : "-"}</td>
                          <td className="px-6 py-5">
                            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              isExpired ? "bg-surface-container-high text-on-surface" :
                              c.isActive ? "bg-green-100 text-green-800" :
                              "bg-orange-100 text-orange-800"
                            }`}>
                              {isExpired ? "منتهي" : c.isActive ? "نشط" : "غير نشط"}
                            </span>
                          </td>
                          <td className="px-6 py-5 text-left">
                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => startEdit(c)} className="p-2 hover:bg-surface-container-high rounded-lg text-on-surface-variant" title="تعديل">
                                <MaterialIcon icon="edit" />
                              </button>
                              <button onClick={() => setConfirmDelete(c.id)} className="p-2 hover:bg-error-container/20 rounded-lg text-error" title="حذف">
                                <MaterialIcon icon="delete" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="p-6 border-t border-outline-variant/40 flex items-center justify-between">
              <span className="text-sm text-on-surface-variant">عرض {coupons.length} من أصل {totalPages * 20 || coupons.length} كوبون</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="p-2 rounded-lg border border-outline-variant/60 hover:bg-surface-container-low transition-colors disabled:opacity-50">
                  <MaterialIcon icon="chevron_right" />
                </button>
                {Array.from({ length: Math.min(totalPages, 3) }).map((_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)}
                    className={`w-10 h-10 rounded-lg font-bold ${page === i + 1 ? "bg-primary text-on-primary" : "border border-outline-variant/60 hover:bg-surface-container-low transition-colors"}`}>
                    {i + 1}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="p-2 rounded-lg border border-outline-variant/60 hover:bg-surface-container-low transition-colors disabled:opacity-50">
                  <MaterialIcon icon="chevron_left" />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 relative h-64 rounded-3xl overflow-hidden bg-primary shadow-2xl">
              <div className="absolute inset-0 p-10 flex flex-col justify-center items-start text-on-primary">
                <h3 className="font-headline text-3xl font-bold max-w-md">أطلق حملة ترويجية جديدة بنقرة واحدة</h3>
                <p className="mt-4 opacity-90 max-w-sm">ساعد عملائك في الحصول على أفضل الصفقات وزد من مبيعاتك بنسبة تصل إلى 40%.</p>
                <button className="mt-6 bg-surface-container-lowest text-primary font-bold px-8 py-3 rounded-full hover:bg-primary-container hover:text-on-primary-container transition-all">ابدأ الآن</button>
              </div>
            </div>
            <div className="bg-surface-container-high rounded-3xl p-8 flex flex-col items-center justify-center text-center space-y-4">
              <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center">
                <MaterialIcon icon="auto_awesome" className="text-4xl text-primary" />
              </div>
              <h4 className="font-headline text-xl font-bold">توليد تلقائي</h4>
              <p className="text-sm text-on-surface-variant">دع النظام يقترح عليك أفضل استراتيجيات الخصم بناءً على سلوك عملائك.</p>
              <button className="text-primary font-bold hover:underline">المزيد من التفاصيل</button>
            </div>
          </div>
        </>
      )}

      {showForm && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditingId(null); }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editingId ? "تعديل" : "إضافة"} كوبون</h3>
              <button onClick={() => { setShowForm(false); setEditingId(null); }} className="btn btn-ghost btn-sm"><MaterialIcon icon="close" /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body space-y-4">
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">الكود *</label>
                    <input type="text" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className="input font-mono" placeholder="مثلاً: WELCOME10" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">النوع</label>
                    <select value={form.discountType} onChange={(e) => setForm({ ...form, discountType: e.target.value as "PERCENTAGE" | "FIXED" })} className="select">
                      <option value="PERCENTAGE">نسبة مئوية</option>
                      <option value="FIXED">مبلغ ثابت</option>
                    </select>
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">القيمة *</label>
                    <input type="number" step="0.01" required value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">الحد الأقصى للخصم</label>
                    <input type="number" step="0.01" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} className="input" />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">الحد الأدنى للطلب</label>
                    <input type="number" step="0.01" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">حد الاستخدام (عام)</label>
                    <input type="number" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} className="input" />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label">الحد الأقصى للاستخدام لكل مستخدم</label>
                    <input type="number" value={form.maxUsesPerUser} onChange={(e) => setForm({ ...form, maxUsesPerUser: e.target.value })} className="input" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">تاريخ الانتهاء</label>
                    <input type="datetime-local" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} className="input" />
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

      <ConfirmModal
        open={confirmDelete !== null}
        title="حذف الكوبون"
        message="هل أنت متأكد من حذف هذا الكوبون؟"
        danger
        onConfirm={() => { if (confirmDelete !== null) deleteCoupon(confirmDelete); }}
        onCancel={() => setConfirmDelete(null)}
      />

      <ConfirmModal
        open={confirmToggle !== null}
        title={confirmToggle?.current ? "تعطيل الكوبون" : "تفعيل الكوبون"}
        message={confirmToggle?.current ? "هل أنت متأكد من تعطيل هذا الكوبون؟" : "هل أنت متأكد من تفعيل هذا الكوبون؟"}
        onConfirm={() => { if (confirmToggle) { toggleCoupon(confirmToggle.id, confirmToggle.current); setConfirmToggle(null); } }}
        onCancel={() => setConfirmToggle(null)}
      />

      {usageModal && (
        <div className="modal-overlay" onClick={() => setUsageModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">استخدامات كوبون {usageModal.coupon.code}</h3>
              <button onClick={() => setUsageModal(null)} className="btn btn-ghost btn-sm"><MaterialIcon icon="close" /></button>
            </div>
            <div className="modal-body">
              {usageModal.loading ? (
                <div className="text-center py-8 text-on-surface-variant">جاري التحميل...</div>
              ) : usageModal.orders.length === 0 ? (
                <div className="empty-state"><div className="empty-state-text">لم يتم استخدام هذا الكوبون بعد</div></div>
              ) : (
                <div className="space-y-2">
                  {usageModal.orders.map((o: any) => (
                    <Link key={o.id} href={`/dashboard/orders/${o.id}`} className="flex items-center justify-between p-3 bg-surface-container-low rounded-xl hover:bg-surface-container-highest transition-colors">
                      <div>
                        <p className="text-sm font-semibold">طلب #{o.orderNumber}</p>
                        <p className="text-xs text-on-surface-variant">{o.user?.name} - {new Date(o.createdAt).toLocaleDateString("ar-EG")}</p>
                      </div>
                      <p className="text-sm font-semibold">{(o.totalAmount || 0).toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
