"use client";
import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import Pagination from "@/components/dashboard/Pagination";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { DashboardImage } from "@/components/dashboard/DashboardImage";
import Modal from "@/components/dashboard/Modal";
import ConfirmModal from "@/components/dashboard/ConfirmModal";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

export default function BlogPage() {
  const [articles, setArticles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (search) params.set("search", search);
    authFetch(`/api/admin/blog?${params}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setArticles(data.data.articles);
          setTotal(data.data.total);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, search, pageSize, refreshKey]);

  async function handleDelete(id: string) {
    const res = await authFetch(`/api/admin/blog/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (data.success) {
      addToast("تم حذف المقال بنجاح", "success");
      setRefreshKey(k => k + 1);
    } else {
      addToast("فشل في حذف المقال", "error");
    }
    setConfirmDeleteId(null);
  }

  const statusBadge = (status: string) => {
    const map: Record<string, string> = { PUBLISHED: "badge badge-success", DRAFT: "badge badge-warning", ARCHIVED: "badge badge-error" };
    return <span className={map[status] || "badge"}>{status === "PUBLISHED" ? "منشور" : status === "DRAFT" ? "مسودة" : "مؤرشف"}</span>;
  };

  const blogColorMap: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    secondary: "bg-secondary/10 text-secondary",
  };
  const stats = [
    { label: "إجمالي المقالات", value: total, icon: "article", color: "primary" },
    { label: "مقالات منشورة", value: articles.filter(a => a.status === "PUBLISHED").length, icon: "check_circle", color: "success" },
    { label: "مسودات", value: articles.filter(a => a.status === "DRAFT").length, icon: "edit_note", color: "warning" },
    { label: "إجمالي المشاهدات", value: articles.reduce((s, a) => s + (a.views || 0), 0), icon: "visibility", color: "secondary" },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <PageHeader title="المدونة" subtitle="إدارة المقالات والمحتوى"
        actions={<button className="btn btn-primary flex items-center gap-2" onClick={() => setShowAddModal(true)}>
          <MaterialIcon icon="add" /> كتابة مقال جديد
        </button>} />

      <div className="grid grid-4">
        {stats.map((stat, i) => (
          <div key={i} className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="stat-label">{stat.label}</p>
                <p className="stat-value">{stat.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${blogColorMap[stat.color] || blogColorMap.primary}`}>
                <MaterialIcon icon={stat.icon} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="p-4 border-b border-outline-variant/40 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <MaterialIcon icon="search" className="absolute right-3 top-1/2 -translate-y-1/2 text-outline-variant" />
            <input className="input w-full pr-10" placeholder="بحث عن مقال..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="input w-auto">
            <option>جميع الحالات</option>
            <option value="PUBLISHED">منشور</option>
            <option value="DRAFT">مسودة</option>
          </select>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 w-full" />)}
          </div>
        ) : articles.length === 0 ? (
          <div className="empty-state p-12">
            <MaterialIcon icon="article" className="text-4xl text-outline" />
            <h4 className="font-semibold mt-2">لا توجد مقالات</h4>
            <p className="text-on-surface-variant">ابدأ بكتابة أول مقال لك</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>العنوان</th>
                  <th>الحالة</th>
                  <th>المشاهدات</th>
                  <th>التاريخ</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {articles.map((article: any) => (
                  <tr key={article.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <DashboardImage src={article.imageUrl} className="w-16 h-16 rounded-lg" />
                        <div>
                          <p className="font-medium text-sm">{article.title}</p>
                          <p className="text-xs text-on-surface-variant">{article.author?.name || "غير معروف"}</p>
                        </div>
                      </div>
                    </td>
                    <td>{statusBadge(article.status)}</td>
                    <td className="text-sm">{article.views || 0}</td>
                    <td className="text-sm text-on-surface-variant whitespace-nowrap">
                      {new Date(article.createdAt).toLocaleDateString("ar-EG")}
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button className="btn btn-ghost btn-sm"><MaterialIcon icon="edit" /></button>
                        <button className="btn btn-ghost btn-sm text-error" onClick={() => setConfirmDeleteId(article.id)}>
                          <MaterialIcon icon="delete" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {total > pageSize && (
          <div className="p-4 border-t border-outline-variant/40">
            <Pagination page={page} setPage={setPage} total={total} pageSize={pageSize} />
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmDeleteId !== null}
        title="حذف المقال"
        message="هل أنت متأكد من حذف هذا المقال؟"
        danger
        onConfirm={() => { if (confirmDeleteId) handleDelete(confirmDeleteId); }}
        onCancel={() => setConfirmDeleteId(null)}
      />
    </div>
  );
}
