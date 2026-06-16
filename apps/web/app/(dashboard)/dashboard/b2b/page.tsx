"use client";
import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import Pagination from "@/components/dashboard/Pagination";
import Modal from "@/components/dashboard/Modal";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { PageHeader } from "@/components/dashboard/PageHeader";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

export default function B2BPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [showApprove, setShowApprove] = useState<string | null>(null);
  const [showReject, setShowReject] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const { addToast } = useToast();

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    authFetch(`/api/admin/b2b?${params}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setCustomers(json.data.customers);
          setTotal(json.data.total);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page, search, statusFilter, pageSize, refreshKey]);

  const handleAction = async (id: string, action: string) => {
    const body: any = { action };
    if (action === "REJECT" && rejectReason) body.reason = rejectReason;
    const res = await authFetch(`/api/admin/b2b/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (json.success) {
      addToast(action === "APPROVE" ? "تم قبول العميل" : "تم رفض العميل", "success");
      setRefreshKey(k => k + 1);
    } else {
      addToast("فشل في تحديث الحالة", "error");
    }
    setShowApprove(null);
    setShowReject(null);
    setRejectReason("");
  };

  const pendingCount = customers.filter(c => c.b2bStatus === "PENDING").length;
  const colorMap: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    warning: "bg-warning/10 text-warning",
    success: "bg-success/10 text-success",
    error: "bg-error/10 text-error",
  };
  const stats = [
    { label: "إجمالي عملاء الجملة", value: total, icon: "business", color: "primary" },
    { label: "بانتظار الموافقة", value: pendingCount, icon: "hourglass_empty", color: "warning" },
    { label: "عملاء نشطون", value: customers.filter(c => c.b2bStatus === "APPROVED").length, icon: "check_circle", color: "success" },
    { label: "عملاء مرفوضون", value: customers.filter(c => c.b2bStatus === "REJECTED").length, icon: "cancel", color: "error" },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <PageHeader title="إدارة عملاء الجملة" subtitle="إدارة وتسجيل عملاء الجملة وطلبات الاعتماد" />

      <div className="grid grid-4">
        {stats.map((stat, i) => (
          <div key={i} className="stat-card">
            <div className="flex items-center justify-between">
              <div>
                <p className="stat-label">{stat.label}</p>
                <p className="stat-value">{stat.value}</p>
              </div>
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${colorMap[stat.color] || colorMap.primary}`}>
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
            <input className="input w-full pr-10" placeholder="بحث..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="input w-auto" value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}>
            <option value="">جميع الحالات</option>
            <option value="PENDING">بانتظار الموافقة</option>
            <option value="APPROVED">مقبول</option>
            <option value="REJECTED">مرفوض</option>
          </select>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 w-full" />)}
          </div>
        ) : customers.length === 0 ? (
          <div className="empty-state p-12">
            <MaterialIcon icon="business" className="text-4xl text-outline" />
            <h4 className="font-semibold mt-2">لا يوجد عملاء جملة</h4>
            <p className="text-on-surface-variant">لم يتم تسجيل أي عميل جملة بعد</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>العميل</th>
                  <th>الشركة</th>
                  <th>السجل التجاري</th>
                  <th>الحالة</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c: any) => (
                  <tr key={c.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="avatar avatar-sm">{c.user?.name?.[0] || "?"}</div>
                        <div>
                          <p className="text-sm font-medium">{c.user?.name}</p>
                          <p className="text-xs text-on-surface-variant">{c.user?.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm">{c.companyName || "—"}</td>
                    <td className="text-sm" dir="ltr">{c.commercialRegister || "—"}</td>
                    <td>
                      <span className={`badge ${
                        c.b2bStatus === "APPROVED" ? "badge-success" :
                        c.b2bStatus === "REJECTED" ? "badge-error" : "badge-warning"
                      }`}>
                        {c.b2bStatus === "APPROVED" ? "مقبول" : c.b2bStatus === "REJECTED" ? "مرفوض" : "معلق"}
                      </span>
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        {c.b2bStatus === "PENDING" && (
                          <>
                            <button className="btn btn-sm btn-primary" onClick={() => setShowApprove(c.id)}>
                              <MaterialIcon icon="check" />
                            </button>
                            <button className="btn btn-sm btn-ghost text-error" onClick={() => setShowReject(c.id)}>
                              <MaterialIcon icon="close" />
                            </button>
                          </>
                        )}
                        <button className="btn btn-ghost btn-sm" onClick={() => setSelected(c.id)}>
                          <MaterialIcon icon="visibility" />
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
        open={!!showApprove}
        onCancel={() => setShowApprove(null)}
        onConfirm={() => handleAction(showApprove!, "APPROVE")}
        title="قبول عميل الجملة"
        message="هل أنت متأكد من قبول هذا العميل في نظام الجملة؟"
      />

      <Modal
        open={!!showReject}
        onClose={() => setShowReject(null)}
        title="رفض عميل الجملة"
        submitLabel="رفض العميل"
        onSubmit={() => handleAction(showReject!, "REJECT")}
        danger
      >
        <div className="space-y-3">
          <label className="block text-sm font-medium">سبب الرفض</label>
          <textarea className="input w-full min-h-[100px]" placeholder="اكتب سبب الرفض..."
            value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
        </div>
      </Modal>
    </div>
  );
}
