"use client";

import { useState, useEffect, useCallback } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

const entityLabels: Record<string, string> = {
  User: "مستخدم", Order: "طلب", Product: "منتج", Category: "تصنيف",
  Coupon: "كوبون", Branch: "فرع", Review: "تقييم", Notification: "إشعار",
  InventoryItem: "مخزون", Setting: "إعداد", B2BProfile: "حساب جملة",
};

const actionColors: Record<string, string> = {
  CREATE: "badge-success", UPDATE: "badge-info", DELETE: "badge-danger",
  STATUS_CHANGE: "badge-warning", APPROVE: "badge-success", REJECT: "badge-danger",
  ASSIGN: "badge-info", TOGGLE: "badge-warning",
};

const actionLabels: Record<string, string> = {
  CREATE: "إنشاء", UPDATE: "تحديث", DELETE: "حذف", STATUS_CHANGE: "تغيير حالة",
  APPROVE: "موافقة", REJECT: "رفض", ASSIGN: "تعيين", TOGGLE: "تفعيل/تعطيل",
  ORDER_CREATED: "طلب جديد", ORDER_STATUS_CHANGED: "تغيير حالة الطلب",
  INVENTORY_ADJUSTED: "تعديل مخزون", B2B_APPROVED: "اعتماد جملة",
  B2B_REJECTED: "رفض جملة", USER_CREATED: "مستخدم جديد",
  REVIEW_UPDATED: "تحديث تقييم", REVIEW_DELETED: "حذف تقييم",
};

export default function AuditLogsPage() {
  const { addToast } = useToast();
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [entityFilter, setEntityFilter] = useState("");
  const [actionFilter, setActionFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "30" });
      if (entityFilter) params.set("entity", entityFilter);
      if (actionFilter) params.set("action", actionFilter);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      const res = await authFetch(`/api/admin/audit-logs?${params}`);
      const data = await res.json();
      if (data.success) {
        setLogs(data.data.logs);
        setTotalPages(data.data.pagination?.totalPages || 1);
        setTotal(data.data.pagination?.total || 0);
      }
    } catch { addToast("فشل تحميل السجل", "error"); }
    setLoading(false);
  }, [page, entityFilter, actionFilter, dateFrom, dateTo, addToast]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  async function handleExport() {
    const params = new URLSearchParams({ limit: "10000" });
    if (entityFilter) params.set("entity", entityFilter);
    if (actionFilter) params.set("action", actionFilter);
    if (dateFrom) params.set("dateFrom", dateFrom);
    if (dateTo) params.set("dateTo", dateTo);
    const res = await authFetch(`/api/admin/audit-logs?${params}`);
    const data = await res.json();
    if (data.success) {
      const csv = ["التاريخ,المستخدم,الإجراء,الكيان,الرقم"].concat(
        data.data.logs.map((l: any) => [
          new Date(l.createdAt).toLocaleString("ar-EG"),
          l.user?.name || "النظام", l.action, l.entity, l.entityId || "",
        ].join(","))
      ).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url; a.download = `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
      URL.revokeObjectURL(url);
      addToast("تم تصدير السجل", "success");
    }
  }

  return (
    <div className="space-y-6 animate-page-enter" dir="rtl">
      <div className="page-header">
        <div>
          <h1 className="page-title">سجل التدقيق</h1>
          <p className="page-subtitle">تتبع كل العمليات والتغييرات في النظام — إجمالي <span className="font-bold text-primary">{total.toLocaleString("ar-EG")}</span> سجل</p>
        </div>
        <div className="flex gap-3">
          <button onClick={handleExport} className="btn btn-secondary">
            <MaterialIcon icon="file_download" />
            <span>تصدير CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-surface-container-low/50 border border-outline-variant/40 rounded-2xl p-4 flex flex-wrap gap-4 items-center shadow-sm">
        <select value={entityFilter} onChange={(e) => { setEntityFilter(e.target.value); setPage(1); }} className="select py-3 text-sm min-w-[140px]">
          <option value="">الكيان: الكل</option>
          {Object.entries(entityLabels).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
        </select>
        <select value={actionFilter} onChange={(e) => { setActionFilter(e.target.value); setPage(1); }} className="select py-3 text-sm min-w-[140px]">
          <option value="">الإجراء: الكل</option>
          {Object.entries(actionLabels).map(([k, v]) => (<option key={k} value={k}>{v}</option>))}
        </select>
        <div className="flex gap-2 items-center">
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input py-3 text-sm" placeholder="من" />
          <span className="text-on-surface-variant text-xs">إلى</span>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input py-3 text-sm" placeholder="إلى" />
        </div>
        <button onClick={() => { setEntityFilter(""); setActionFilter(""); setDateFrom(""); setDateTo(""); setPage(1); }} className="p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg transition-all" title="إعادة تعيين">
          <MaterialIcon icon="restart_alt" />
        </button>
      </div>

      <div className="table-wrap">
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead className="table-head">
              <tr>
                <th>التاريخ</th>
                <th>المستخدم</th>
                <th>الإجراء</th>
                <th>الكيان</th>
                <th>الرقم</th>
                <th className="text-left">التفاصيل</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td><div className="skeleton h-4 w-24 rounded" /></td>
                    <td><div className="skeleton h-4 w-20 rounded" /></td>
                    <td><div className="skeleton h-6 w-16 rounded" /></td>
                    <td><div className="skeleton h-4 w-16 rounded" /></td>
                    <td><div className="skeleton h-4 w-12 rounded" /></td>
                    <td><div className="skeleton h-8 w-24 rounded" /></td>
                  </tr>
                ))
              ) : logs.length === 0 ? (
                <tr><td colSpan={6}>
                  <div className="empty-state">
                    <div className="empty-state-icon"><MaterialIcon icon="history" /></div>
                    <div className="empty-state-text">لا توجد سجلات</div>
                  </div>
                </td></tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-surface-container-low/50 transition-colors group cursor-pointer" onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}>
                    <td className="text-sm text-on-surface-variant whitespace-nowrap">
                      <div>{new Date(log.createdAt).toLocaleDateString("ar-EG")}</div>
                      <div className="text-[10px]">{new Date(log.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</div>
                    </td>
                    <td className="text-sm font-medium">{log.user?.name || "النظام"}</td>
                    <td>
                      <span className={`badge ${actionColors[log.action] || "badge-neutral"} text-[10px]`}>
                        {actionLabels[log.action] || log.action}
                      </span>
                    </td>
                    <td className="text-sm">{entityLabels[log.entity] || log.entity}</td>
                    <td className="text-sm font-mono">{log.entityId || "—"}</td>
                    <td className="text-left">
                      <button className="p-2 text-on-surface-variant hover:text-primary hover:bg-primary/10 rounded-lg transition-colors" title="عرض التفاصيل">
                        <MaterialIcon icon={expandedId === log.id ? "expand_less" : "expand_more"} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {expandedId !== null && (
          <div className="p-4 border-t border-outline-variant/40 bg-surface-container-low/50">
            {(() => {
              const log = logs.find(l => l.id === expandedId);
              if (!log) return null;
              return (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-on-surface-variant">تفاصيل التغيير:</p>
                  <div className="grid grid-cols-2 gap-4">
                    {log.oldValue && (
                      <div>
                        <p className="text-xs text-error font-bold mb-1">قبل:</p>
                        <pre className="text-xs bg-error/5 p-3 rounded-xl overflow-auto max-h-[200px] whitespace-pre-wrap">{JSON.stringify(log.oldValue, null, 2)}</pre>
                      </div>
                    )}
                    {log.newValue && (
                      <div>
                        <p className="text-xs text-success font-bold mb-1">بعد:</p>
                        <pre className="text-xs bg-success/5 p-3 rounded-xl overflow-auto max-h-[200px] whitespace-pre-wrap">{JSON.stringify(log.newValue, null, 2)}</pre>
                      </div>
                    )}
                    {!log.oldValue && !log.newValue && <p className="text-xs text-on-surface-variant">لا تفاصيل متاحة</p>}
                  </div>
                  {log.ipAddress && <p className="text-[10px] text-on-surface-variant">IP: {log.ipAddress}</p>}
                </div>
              );
            })()}
          </div>
        )}

        {totalPages > 1 && (
          <div className="px-6 py-4 bg-surface-container-low/30 flex items-center justify-between border-t border-outline-variant/40">
            <p className="text-sm text-on-surface-variant">عرض <span className="font-bold text-on-surface">{logs.length}</span> من أصل <span className="font-bold text-on-surface">{total.toLocaleString("ar-EG")}</span> سجل</p>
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
    </div>
  );
}