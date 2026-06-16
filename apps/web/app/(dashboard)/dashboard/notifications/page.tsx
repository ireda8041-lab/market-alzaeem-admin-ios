"use client";

import { useState, useEffect, useCallback } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { Skeleton } from "@/components/ui/shared";
import { NOTIFICATION_TYPES } from "@/lib/notification-types";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

const typeLabels: Record<string, string> = {
  ORDER_CREATED: "طلب جديد",
  ORDER_STATUS_CHANGED: "تحديث حالة",
  PROMOTION: "عرض ترويجي",
  SYSTEM: "تنبيه نظام",
  LOW_STOCK: "مخزون منخفض",
  WALLET_CREDIT: "رصيد المحفظة",
  REFERRAL_REWARD: "مكافأة دعوة",
  FINANCIAL_SETTLEMENT: "تسوية عهدة",
  SUPPLIER_BILL: "فاتورة مورد",
};

const typeColors: Record<string, string> = {
  ORDER_CREATED: "badge-info",
  ORDER_STATUS_CHANGED: "badge-primary",
  PROMOTION: "badge-warning",
  SYSTEM: "badge-neutral",
  LOW_STOCK: "badge-danger",
  WALLET_CREDIT: "badge-success",
  REFERRAL_REWARD: "badge-success",
  FINANCIAL_SETTLEMENT: "badge-success",
  SUPPLIER_BILL: "badge-warning",
};

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "منذ لحظات";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `منذ ${minutes} دقائق`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `منذ ${hours} ساعات`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `منذ ${days} أيام`;
  return new Date(dateStr).toLocaleDateString("ar-EG");
}

export default function NotificationsPage() {
  const { addToast } = useToast();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [typeFilter, setTypeFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [selectAll, setSelectAll] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmMarkRead, setConfirmMarkRead] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (typeFilter) params.set("type", typeFilter);
      const res = await authFetch(`/api/admin/notifications?${params}`);
      const data = await res.json();
      if (data.success) {
        setNotifications(data.data.notifications || []);
        setTotalPages(data.data.pagination?.totalPages || 1);
        setTotal(data.data.pagination?.total || 0);
      } else {
        setError("فشل تحميل الإشعارات");
      }
    } catch {
      setError("حدث خطأ أثناء التحميل");
    } finally {
      setLoading(false);
    }
  }, [page, typeFilter]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  function handleSelectAll() {
    if (selectAll) {
      setSelectedIds(new Set());
      setSelectAll(false);
    } else {
      setSelectedIds(new Set(notifications.map((n: any) => n.id)));
      setSelectAll(true);
    }
  }

  function toggleSelect(id: number) {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
    setSelectAll(next.size === notifications.length && notifications.length > 0);
  }

  async function handleBulkDelete() {
    try {
      const ids = Array.from(selectedIds);
      await Promise.all(ids.map(id => authFetch(`/api/admin/notifications?id=${id}`, { method: "DELETE" })));
      setNotifications(prev => prev.filter((n: any) => !selectedIds.has(n.id)));
      setSelectedIds(new Set());
      setSelectAll(false);
      setConfirmDelete(false);
      addToast(`تم حذف ${ids.length} إشعار`, "success");
    } catch {
      addToast("فشل حذف الإشعارات", "error");
    }
  }

  async function handleBulkMarkRead() {
    try {
      const ids = Array.from(selectedIds);
      await Promise.all(ids.map(id => authFetch('/api/notifications/my', { method: 'PATCH', body: JSON.stringify({ id }) })));
      setNotifications(prev => prev.map((n: any) => selectedIds.has(n.id) ? { ...n, isRead: true } : n));
      setSelectedIds(new Set());
      setSelectAll(false);
      setConfirmMarkRead(false);
      addToast("تم تحديث الإشعارات", "success");
    } catch {
      addToast("فشل تحديث الإشعارات", "error");
    }
  }

  async function deleteNotification(id: number) {
    await authFetch(`/api/admin/notifications?id=${id}`, { method: "DELETE" });
    setNotifications(prev => prev.filter((n: any) => n.id !== id));
    setSelectedIds(prev => { const next = new Set(prev); next.delete(id); return next; });
    addToast("تم حذف الإشعار", "success");
  }

  async function markAsRead(id: number) {
    await authFetch('/api/notifications/my', { method: 'PATCH', body: JSON.stringify({ id }) });
    setNotifications(prev => prev.map((n: any) => n.id === id ? { ...n, isRead: true } : n));
  }

  const hasSelected = selectedIds.size > 0;

  return (
    <div className="space-y-6 animate-page-enter" dir="rtl">
      <div className="page-header">
        <div>
          <h1 className="page-title">الإشعارات</h1>
          <p className="page-subtitle">عرض وإدارة جميع الإشعارات</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-on-surface-variant">{total.toLocaleString("ar-EG")} إشعار</span>
        </div>
      </div>

      <div className="bg-surface-container-low/50 border border-outline-variant/40 rounded-2xl p-4 flex flex-wrap gap-3 items-center shadow-sm">
        <div className="flex items-center gap-2 flex-wrap">
          <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPage(1); }} className="select w-auto min-w-[140px] text-sm">
            <option value="">جميع الأنواع</option>
            {Object.entries(typeLabels).map(([k, l]) => (
              <option key={k} value={k}>{l}</option>
            ))}
          </select>
          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="input w-auto text-sm" placeholder="من تاريخ" />
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="input w-auto text-sm" placeholder="إلى تاريخ" />
          <div className="relative">
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none" style={{ fontSize: '1rem' }}>search</span>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} className="input w-48 text-sm pr-9" placeholder="بحث..." />
          </div>
        </div>
      </div>

      {hasSelected && (
        <div className="flex items-center gap-3 px-1">
          <label className="checkbox-label">
            <input type="checkbox" checked={selectAll} onChange={handleSelectAll} className="checkbox" />
            <span className="text-sm font-medium">تحديد الكل</span>
          </label>
          <span className="text-sm text-on-surface-variant">{selectedIds.size} مختار</span>
          <button onClick={() => setConfirmMarkRead(true)} className="btn btn-ghost btn-sm text-primary">
            <MaterialIcon icon="done_all" /> تحديد كمقروء
          </button>
          <button onClick={() => setConfirmDelete(true)} className="btn btn-ghost btn-sm text-error">
            <MaterialIcon icon="delete" /> حذف المحدد
          </button>
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="flex items-start gap-4 px-5 py-3">
                <Skeleton className="w-5 h-5 rounded shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-5 w-16 rounded-full" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                  <Skeleton className="h-3 w-48" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-4 w-12 shrink-0" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="empty-state">
            <div className="empty-state-icon"><MaterialIcon icon="error_outline" /></div>
            <div className="empty-state-text">{error}</div>
            <div className="empty-state-action">
              <button onClick={fetchNotifications} className="btn btn-primary btn-sm">إعادة المحاولة</button>
            </div>
          </div>
        ) : notifications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon"><MaterialIcon icon="notifications_off" /></div>
            <div className="empty-state-text">لا توجد إشعارات</div>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/30">
            {notifications.map((n: any) => {
              const typeInfo = typeLabels[n.type] || n.type;
              const typeColor = typeColors[n.type] || "badge-neutral";
              return (
                <div key={n.id} className={`px-5 py-4 hover:bg-surface-container/50 transition-colors ${!n.isRead ? 'bg-primary-container/5' : ''}`}>
                  <div className="flex items-start gap-3">
                    <input type="checkbox" checked={selectedIds.has(n.id)} onChange={() => toggleSelect(n.id)} className="checkbox mt-1" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={`badge ${typeColor} text-[10px]`}>{typeInfo}</span>
                        <span className="font-medium text-sm text-on-surface">{n.title}</span>
                        {!n.isRead && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                      </div>
                      <p className="text-xs text-on-surface-variant line-clamp-2 mb-1">{n.body}</p>
                      <div className="flex items-center gap-3 text-[10px] text-on-surface-variant/60">
                        <span>{timeAgo(n.createdAt)}</span>
                        <span>{new Date(n.createdAt).toLocaleDateString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!n.isRead && (
                        <button onClick={() => markAsRead(n.id)} className="p-1.5 hover:bg-primary/10 rounded-lg text-primary transition-colors" title="تحديد كمقروء">
                          <MaterialIcon icon="done" className="text-base" />
                        </button>
                      )}
                      <button onClick={() => deleteNotification(n.id)} className="p-1.5 hover:bg-error/10 rounded-lg text-error transition-colors" title="حذف">
                        <MaterialIcon icon="delete" className="text-base" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {totalPages > 1 && !loading && !error && (
          <div className="px-6 py-4 bg-surface-container-low/30 flex items-center justify-between border-t border-outline-variant/40">
            <p className="text-sm text-on-surface-variant">
              عرض <span className="font-bold text-on-surface">{notifications.length}</span> من أصل <span className="font-bold text-on-surface">{total.toLocaleString("ar-EG")}</span> إشعار
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-50">
                <MaterialIcon icon="chevron_right" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => (
                <button key={i} onClick={() => setPage(i + 1)} className={`w-10 h-10 rounded-lg border text-sm font-medium transition-colors ${page === i + 1 ? 'bg-primary text-on-primary border-primary' : 'border-outline-variant text-on-surface-variant hover:bg-surface-container-high'}`}>
                  {i + 1}
                </button>
              ))}
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-10 h-10 rounded-lg border border-outline-variant flex items-center justify-center hover:bg-surface-container-high transition-colors disabled:opacity-50">
                <MaterialIcon icon="chevron_left" />
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal open={confirmDelete} title="حذف الإشعارات" message={`هل أنت متأكد من حذف ${selectedIds.size} إشعار؟`} danger onConfirm={handleBulkDelete} onCancel={() => setConfirmDelete(false)} />
      <ConfirmModal open={confirmMarkRead} title="تحديد كمقروء" message={`تحديد ${selectedIds.size} إشعار كمقروء؟`} onConfirm={handleBulkMarkRead} onCancel={() => setConfirmMarkRead(false)} />
    </div>
  );
}
