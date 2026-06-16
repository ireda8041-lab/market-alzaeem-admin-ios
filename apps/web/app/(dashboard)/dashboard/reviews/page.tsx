"use client";

import { useState, useEffect, useCallback } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { DashboardImage } from "@/components/dashboard/DashboardImage";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

type Tab = "all" | "pending" | "approved";

export default function ReviewsPage() {
  const { addToast } = useToast();
  const [reviews, setReviews] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);

  const fetchReviews = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (tab === "pending") params.set("approved", "false");
      if (tab === "approved") params.set("approved", "true");
      if (search) params.set("search", search);
      const res = await authFetch(`/api/admin/reviews?${params}`);
      const data = await res.json();
      if (data.success) {
        setReviews(data.data.reviews);
        setTotalPages(data.data.pagination?.totalPages || 1);
        setTotal(data.data.pagination?.total || 0);
      }
    } catch { addToast("فشل تحميل التقييمات", "error"); }
    setLoading(false);
  }, [page, tab, search, addToast]);

  useEffect(() => { fetchReviews(); }, [fetchReviews]);

  async function approveReview(id: number, isApproved: boolean) {
    try {
      const res = await authFetch("/api/admin/reviews", {
        method: "PATCH",
        body: JSON.stringify({ id, isApproved }),
      });
      const data = await res.json();
      if (data.success) {
        addToast(isApproved ? "تم قبول التقييم" : "تم رفض التقييم", "success");
        fetchReviews();
      } else addToast(data.message || "فشل", "error");
    } catch { addToast("فشل تحديث التقييم", "error"); }
  }

  async function deleteReview(id: number) {
    try {
      const res = await authFetch(`/api/admin/reviews?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        addToast("تم حذف التقييم", "success");
        setReviews(prev => prev.filter(r => r.id !== id));
      } else addToast(data.message || "فشل", "error");
    } catch { addToast("فشل الحذف", "error"); }
    setDeleteConfirm(null);
  }

  const pendingCount = reviews.filter(r => !r.isApproved).length;
  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const fiveStarCount = reviews.filter(r => r.rating === 5).length;

  return (
    <div className="space-y-6 animate-page-enter" dir="rtl">
      <div className="page-header">
        <div>
          <h1 className="page-title">التقييمات</h1>
          <p className="page-subtitle">مراجعة وإدارة تقييمات المنتجات — إجمالي <span className="font-bold text-primary">{total.toLocaleString("ar-EG")}</span> تقييم</p>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="flex justify-between items-start">
            <div>
              <p className="stat-label">إجمالي التقييمات</p>
              <p className="stat-value">{total.toLocaleString("ar-EG")}</p>
            </div>
            <div className="stat-icon"><MaterialIcon icon="star" /></div>
          </div>
          <div className="stat-accent stat-accent-amber" />
        </div>
        <div className="stat-card">
          <div className="flex justify-between items-start">
            <div>
              <p className="stat-label">بانتظار الموافقة</p>
              <p className="stat-value">{pendingCount}</p>
            </div>
            <div className="stat-icon" style={{ background: "color-mix(in srgb, var(--warning) 10%, transparent)", color: "var(--warning)" }}><MaterialIcon icon="hourglass_empty" /></div>
          </div>
          <div className="stat-accent stat-accent-amber" />
        </div>
        <div className="stat-card">
          <div className="flex justify-between items-start">
            <div>
              <p className="stat-label">متوسط التقييم</p>
              <p className="stat-value">{avgRating.toFixed(1)}</p>
            </div>
            <div className="stat-icon"><MaterialIcon icon="analytics" /></div>
          </div>
          <div className="stat-accent stat-accent-green" />
        </div>
        <div className="stat-card">
          <div className="flex justify-between items-start">
            <div>
              <p className="stat-label">تقييمات 5 نجوم</p>
              <p className="stat-value">{fiveStarCount}</p>
            </div>
            <div className="stat-icon" style={{ background: "color-mix(in srgb, var(--success) 10%, transparent)", color: "var(--success)" }}><MaterialIcon icon="emoji_events" /></div>
          </div>
          <div className="stat-accent stat-accent-green" />
        </div>
      </div>

      <div className="bg-surface-container-low/50 border border-outline-variant/40 rounded-2xl p-4 flex flex-wrap gap-4 items-center shadow-sm">
        <div className="tabs flex-wrap">
          {([{ k: "all", l: "الكل" }, { k: "pending", l: "بانتظار الموافقة" }, { k: "approved", l: "مقبول" }] as const).map(({ k, l }) => (
            <button key={k} onClick={() => { setTab(k); setPage(1); }} className={`tab ${tab === k ? "tab-active" : ""}`}>{l}</button>
          ))}
        </div>
        <div className="flex-1 min-w-[200px] relative">
          <MaterialIcon icon="search" className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input type="text" placeholder="بحث بالمنتج أو العميل..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchReviews()}
            className="input w-full pr-10 py-3 text-sm" />
        </div>
      </div>

      <div className="table-wrap">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="table-head">
              <tr>
                <th>المنتج</th>
                <th>العميل</th>
                <th className="text-center">التقييم</th>
                <th>التعليق</th>
                <th>التاريخ</th>
                <th className="text-center">الحالة</th>
                <th className="text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td><div className="skeleton h-10 w-32 rounded" /></td>
                    <td><div className="skeleton h-4 w-20 rounded" /></td>
                    <td><div className="skeleton h-4 w-16 rounded" /></td>
                    <td><div className="skeleton h-4 w-48 rounded" /></td>
                    <td><div className="skeleton h-4 w-20 rounded" /></td>
                    <td><div className="skeleton h-6 w-16 rounded" /></td>
                    <td><div className="skeleton h-8 w-24 rounded" /></td>
                  </tr>
                ))
              ) : reviews.length === 0 ? (
                <tr><td colSpan={7}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><MaterialIcon icon="rate_review" /></div>
                    <div className="empty-state-text">لا توجد تقييمات</div>
                  </div>
                </td></tr>
              ) : (
                reviews.map((review) => (
                  <tr key={review.id} className="hover:bg-surface-container-low/50 transition-colors group">
                    <td>
                      <div className="flex items-center gap-3">
                        <DashboardImage src={review.product?.imageUrl} className="w-10 h-10 rounded-lg" />
                        <div>
                          <p className="font-bold text-on-surface text-sm">{review.product?.name || "—"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm">{review.user?.name || "—"}</td>
                    <td className="text-center">
                      <div className="flex items-center justify-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <span key={i} className={`material-symbols-outlined ${i < review.rating ? "text-warning" : "text-on-surface-variant/30"}`} style={{ fontVariationSettings: "'FILL' 1, 'wght' 400, 'opsz' 24", fontSize: "0.9rem", lineHeight: 1 }}>star</span>
                        ))}
                      </div>
                    </td>
                    <td className="text-sm text-on-surface-variant max-w-xs truncate">{review.comment || "—"}</td>
                    <td className="text-sm text-on-surface-variant">{new Date(review.createdAt).toLocaleDateString("ar-EG")}</td>
                    <td className="text-center">
                      <span className={`badge ${review.isApproved ? "badge-success" : "badge-warning"}`}>
                        {review.isApproved ? "مقبول" : "بانتظار"}
                      </span>
                    </td>
                    <td className="text-left">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        {!review.isApproved && (
                          <button onClick={() => approveReview(review.id, true)} className="p-2 hover:bg-success/10 text-success rounded-lg transition-colors" title="قبول">
                            <MaterialIcon icon="check_circle" />
                          </button>
                        )}
                        {review.isApproved && (
                          <button onClick={() => approveReview(review.id, false)} className="p-2 hover:bg-warning/10 text-warning rounded-lg transition-colors" title="رفض">
                            <MaterialIcon icon="cancel" />
                          </button>
                        )}
                        <button onClick={() => setDeleteConfirm(review.id)} className="p-2 hover:bg-error/10 text-error rounded-lg transition-colors" title="حذف">
                          <MaterialIcon icon="delete" />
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
          <div className="px-6 py-4 bg-surface-container-low/30 flex items-center justify-between border-t border-outline-variant/40">
            <p className="text-sm text-on-surface-variant">عرض <span className="font-bold text-on-surface">{reviews.length}</span> من أصل <span className="font-bold text-on-surface">{total.toLocaleString("ar-EG")}</span> تقييم</p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-50">
                <MaterialIcon icon="chevron_right" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let p: number;
                if (totalPages <= 5) p = i + 1;
                else if (page <= 3) p = i + 1;
                else if (page >= totalPages - 2) p = totalPages - 4 + i;
                else p = page - 2 + i;
                return (
                  <button key={p} onClick={() => setPage(p)}
                    className={`w-10 h-10 rounded-lg font-bold shadow-sm ${page === p ? "bg-primary text-on-primary" : "border border-outline-variant hover:bg-surface-container-high transition-colors"}`}>
                    {p.toLocaleString("ar-EG")}
                  </button>
                );
              })}
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-50">
                <MaterialIcon icon="chevron_left" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={deleteConfirm !== null}
        title="حذف التقييم"
        message="هل أنت متأكد من حذف هذا التقييم؟"
        danger
        onConfirm={() => { if (deleteConfirm) deleteReview(deleteConfirm); }}
        onCancel={() => setDeleteConfirm(null)}
      />
    </div>
  );
}