"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { StatusBadge } from "@/components/dashboard";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { ButtonLoading } from "@/components/dashboard/ButtonLoading";
import { DashboardImage } from "@/components/dashboard/DashboardImage";

interface Order {
  id: number; orderNumber: string; totalAmount: number; subtotal: number;
  discountAmount: number; deliveryFee: number; taxAmount: number;
  status: string; paymentStatus: string; paymentMethod: string;
  createdAt: string; customerNote: string | null; adminNote: string | null;
  user: { id: number; name: string; phone: string; customerType: string };
  branch: { id: number; name: string } | null;
  items: { id: number; quantity: number; price: number; total: number; product?: { id: number; name: string; imageUrl?: string } }[];
  _count: { items: number };
  deliveryAgentId: number | null;
}

const statuses = ["PENDING", "ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REJECTED", "RETURNED"];
const statusLabels: Record<string, string> = {
  PENDING: "قيد الانتظار", ACCEPTED: "مقبول", PREPARING: "قيد التحضير",
  READY: "جاهز", OUT_FOR_DELIVERY: "قيد التوصيل", DELIVERED: "تم التوصيل",
  CANCELLED: "ملغي", REJECTED: "مرفوض", RETURNED: "مرتجع",
};
const paymentMethods = ["CASH_ON_DELIVERY", "CARD", "WALLET", "BANK_TRANSFER", "CREDIT"];
const paymentLabels: Record<string, string> = {
  CASH_ON_DELIVERY: "الدفع عند الاستلام", CARD: "بطاقة", WALLET: "محفظة", BANK_TRANSFER: "تحويل بنكي", CREDIT: "ائتمان",
};

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [customerType, setCustomerType] = useState("");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [branches, setBranches] = useState<{ id: number; name: string }[]>([]);
  const [branchFilter, setBranchFilter] = useState("");
  const [exporting, setExporting] = useState(false);
  const [confirmBatchStatus, setConfirmBatchStatus] = useState<string | null>(null);
  const { addToast } = useToast();
  const searchParams = useSearchParams();
  const userId = searchParams.get("userId");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (statusFilter) params.set("status", statusFilter);
      if (search) params.set("search", search);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      if (branchFilter) params.set("branchId", branchFilter);
      if (customerType) params.set("customerType", customerType);
      if (paymentFilter) params.set("paymentMethod", paymentFilter);
      if (paymentStatusFilter) params.set("paymentStatus", paymentStatusFilter);
      if (userId) params.set("userId", userId);

      const res = await authFetch(`/api/admin/orders?${params}`);
      const data = await res.json();
      if (data.success) {
        setOrders(data.data.orders);
        setTotalPages(data.data.pagination.totalPages);
        setTotal(data.data.pagination.total);
      }
    } catch { addToast("فشل تحميل الطلبات", "error"); }
    setLoading(false);
  }, [page, statusFilter, search, dateFrom, dateTo, branchFilter, customerType, paymentFilter, paymentStatusFilter, userId]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  useEffect(() => {
    authFetch("/api/admin/branches").then(r => r.json()).then(d => {
      if (d.success) setBranches(d.data.branches || []);
    }).catch(() => { addToast("فشل تحميل الفروع", "error"); });
  }, []);

  async function updateStatus(orderId: number, newStatus: string) {
    if (!newStatus) return;
    try {
      await authFetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH", body: JSON.stringify({ status: newStatus }),
      });
      fetchOrders();
    } catch { addToast("فشل تحديث الحالة", "error"); }
  }

  async function batchStatus(newStatus: string) {
    if (selectedIds.length === 0) return;
    setConfirmBatchStatus(newStatus);
  }

  async function exportOrders(format: "xlsx" | "csv") {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      if (branchFilter) params.set("branchId", branchFilter);
      if (paymentFilter) params.set("paymentMethod", paymentFilter);
      if (customerType) params.set("customerType", customerType);
      params.set("format", format);

      const res = await authFetch(`/api/admin/orders/export?${params}`);
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `orders-${Date.now()}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch { addToast("فشل التصدير", "error"); }
    setExporting(false);
  }

  const todaySales = useMemo(() =>
    orders
      .filter(o => new Date(o.createdAt).toDateString() === new Date().toDateString())
      .reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  );
  const pendingCount = useMemo(() =>
    orders.filter(o => ["PENDING", "ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY"].includes(o.status)).length,
    [orders]
  );
  const deliveredCount = useMemo(() =>
    orders.filter(o => o.status === "DELIVERED").length,
    [orders]
  );
  const avgOrderValue = useMemo(() =>
    orders.length > 0 ? orders.reduce((sum, o) => sum + o.totalAmount, 0) / orders.length : 0,
    [orders]
  );

  const mostSelling = useMemo(() => {
    const counts: Record<number, { name: string; qty: number; total: number; imageUrl?: string }> = {};
    orders.forEach(o => {
      (o.items || []).forEach(item => {
        const pid = item.product?.id || item.id;
        if (!counts[pid]) counts[pid] = { name: item.product?.name || `منتج #${pid}`, qty: 0, total: 0, imageUrl: item.product?.imageUrl };
        counts[pid].qty += item.quantity;
        counts[pid].total += item.total;
      });
    });
    return Object.entries(counts)
      .map(([id, v]) => ({ id: Number(id), ...v }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  }, [orders]);

  const recentActivities = useMemo(() =>
    [...orders]
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 8),
    [orders]
  );

  const toggleSelect = useCallback((id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (selectedIds.length === orders.length) setSelectedIds([]);
    else setSelectedIds(orders.map(o => o.id));
  }, [orders, selectedIds]);

  const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
    <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
  );

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">إدارة المبيعات</h1>
          <p className="page-subtitle">تتبع وحلل جميع طلبات المتجر من مكان واحد</p>
        </div>
        <div className="flex gap-3">
          <ButtonLoading isLoading={exporting} loadingText="جاري التصدير...">
            <button onClick={() => exportOrders("xlsx")} className="btn btn-secondary">
              <MaterialIcon icon="file_download" />
              <span>تصدير Excel</span>
            </button>
          </ButtonLoading>
          <button onClick={() => window.print()} className="btn btn-secondary">
            <MaterialIcon icon="print" />
            <span>طباعة التقارير</span>
          </button>
        </div>
      </div>

      <div className="bg-surface-container-low/50 border border-outline-variant/40 rounded-2xl p-4 flex flex-wrap gap-4 items-center shadow-sm">
        <div className="flex-1 min-w-[200px]">
          <label className="form-label">حالة الطلب</label>
          <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="select">
            <option value="">الكل</option>
            {statuses.map((s) => (<option key={s} value={s}>{statusLabels[s]}</option>))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="form-label">طريقة الدفع</label>
          <select value={paymentFilter} onChange={(e) => { setPaymentFilter(e.target.value); setPage(1); }} className="select">
            <option value="">الكل</option>
            {paymentMethods.map((m) => (<option key={m} value={m}>{paymentLabels[m]}</option>))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="form-label">الفترة الزمنية</label>
          <div className="flex gap-2 items-center">
            <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input" />
            <span className="text-on-surface-variant text-xs">إلى</span>
            <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input" />
          </div>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="form-label">الفرع</label>
          <select value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }} className="select">
            <option value="">جميع الفروع</option>
            {branches.map((b) => (<option key={b.id} value={b.id}>{b.name}</option>))}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="form-label">نوع العميل</label>
          <select value={customerType} onChange={(e) => { setCustomerType(e.target.value); setPage(1); }} className="select">
            <option value="">الكل</option>
            <option value="B2C">تجزئة</option>
            <option value="B2B">جملة</option>
          </select>
        </div>
        <button onClick={fetchOrders} className="btn btn-primary self-end">
          <MaterialIcon icon="filter_alt" />
          <span>تطبيق</span>
        </button>
        <button onClick={() => { setStatusFilter(""); setPaymentFilter(""); setPaymentStatusFilter(""); setBranchFilter(""); setCustomerType(""); setDateFrom(""); setDateTo(""); setSearch(""); setPage(1); }} className="self-end p-2 text-on-surface-variant hover:bg-surface-container-high rounded-lg transition-all" title="إعادة تعيين">
          <MaterialIcon icon="restart_alt" />
        </button>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-label">إجمالي المبيعات (اليوم)</div>
          <div className="stat-value text-primary">{todaySales.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</div>
          <div className="stat-trend up">{orders.length > 0 ? "+" : ""}{orders.length > 0 ? Math.round((todaySales / orders.reduce((s, o) => s + o.totalAmount, 0)) * 100) : 0}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">طلبات قيد التنفيذ</div>
          <div className="stat-value">{pendingCount}</div>
          {pendingCount > 0 && <span className="badge badge-warning">قيد التشغيل</span>}
        </div>
        <div className="stat-card">
          <div className="stat-label">طلبات تم توصيلها</div>
          <div className="stat-value">{deliveredCount}</div>
          <div className="text-on-surface-variant text-xs">خلال هذه الصفحة</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">متوسط قيمة الطلب</div>
          <div className="stat-value">{avgOrderValue.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</div>
          <div className="stat-trend text-primary">مستقر</div>
        </div>
      </div>

      {selectedIds.length > 0 && (
        <div className="flex items-center gap-3 p-4 bg-primary-fixed rounded-xl border border-primary/20">
          <span className="text-sm font-bold text-on-primary-fixed">{selectedIds.length} طلب محدد</span>
          <div className="flex gap-2 items-center">
            <select value="" onChange={(e) => { if (e.target.value) setConfirmBatchStatus(e.target.value); e.target.value = ""; }} className="select">
              <option value="">تغيير الحالة...</option>
              {["ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].map(s => (
                <option key={s} value={s}>{statusLabels[s] || "غير معروف"}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmBatchStatus !== null}
        title="تحديث حالة الطلبات"
        message={`هل أنت متأكد من تغيير حالة ${selectedIds.length} طلب إلى ${statusLabels[confirmBatchStatus || ""] || "غير معروف"}؟`}
        onConfirm={async () => {
          if (!confirmBatchStatus) return;
          try {
            await authFetch("/api/admin/orders/batch", {
              method: "PATCH",
              body: JSON.stringify({ ids: selectedIds, status: confirmBatchStatus }),
            });
            addToast(`تم تحديث ${selectedIds.length} طلب`, "success");
            setSelectedIds([]);
            fetchOrders();
          } catch { addToast("فشل تحديث الحالة", "error"); }
          setConfirmBatchStatus(null);
        }}
        onCancel={() => setConfirmBatchStatus(null)}
      />

      <div className="table-wrap">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-right">
            <thead className="table-head">
              <tr>
                {selectedIds.length > 0 && (
                  <th className="w-10">
                    <input type="checkbox" className="checkbox" checked={selectedIds.length === orders.length && orders.length > 0} onChange={toggleSelectAll} />
                  </th>
                )}
                <th>رقم الطلب</th>
                <th>العميل</th>
                <th>المنتجات</th>
                <th>الإجمالي</th>
                <th>حالة الدفع</th>
                <th>الفرع</th>
                <th>حالة الطلب</th>
                <th>التاريخ</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {selectedIds.length > 0 && <td><div className="skeleton h-4 w-4 rounded" /></td>}
                    {Array.from({ length: 9 }).map((_, j) => (
                      <td key={j}><div className="skeleton h-4 w-3/4 rounded" /></td>
                    ))}
                  </tr>
                ))
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={selectedIds.length > 0 ? 11 : 10}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <MaterialIcon icon="shopping_cart_off" />
                      </div>
                      <div className="empty-state-text">لا توجد طلبات تطابق معايير البحث</div>
                      <button onClick={() => { setStatusFilter(""); setPaymentFilter(""); setPaymentStatusFilter(""); setBranchFilter(""); setCustomerType(""); setDateFrom(""); setDateTo(""); setSearch(""); setPage(1); }} className="btn btn-sm btn-primary empty-state-action">
                        <MaterialIcon icon="restart_alt" />
                        <span>إعادة تعيين الفلاتر</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                orders.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-lowest transition-colors">
                    {selectedIds.length > 0 && (
                      <td>
                        <input type="checkbox" className="checkbox" checked={selectedIds.includes(row.id)} onChange={() => toggleSelect(row.id)} />
                      </td>
                    )}
                    <td>
                      <Link href={`/dashboard/orders/${row.id}`} className="font-bold text-primary hover:opacity-80 text-sm font-mono">
                        {row.orderNumber}
                      </Link>
                    </td>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-secondary-container flex items-center justify-center text-on-secondary-container font-bold text-sm">
                          {row.user?.name?.charAt(0) || "?"}
                        </div>
                        <div>
                          <p className="font-bold text-on-surface">{row.user?.name}</p>
                          <p className="text-xs text-on-surface-variant">{row.user?.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm text-on-surface-variant">{row._count?.items || row.items?.length || 0} قطع</td>
                    <td>
                      <div className="text-sm">
                        <span className="font-bold text-on-surface">{row.totalAmount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                        <span className="text-xs mr-0.5 text-on-surface-variant">ج.م</span>
                        {row.discountAmount > 0 && <p className="text-[10px] text-danger">-{row.discountAmount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} خصم</p>}
                      </div>
                    </td>
                    <td>
                      <div>
                        <StatusBadge status={row.paymentStatus} />
                        <p className="text-[10px] mt-0.5 text-on-surface-variant">{paymentLabels[row.paymentMethod] || "غير معروف"}</p>
                      </div>
                    </td>
                    <td className="text-sm text-on-surface-variant">{row.branch?.name || "-"}</td>
                    <td>
                      <StatusBadge status={row.status} />
                    </td>
                    <td>
                      <div className="text-sm text-on-surface-variant">
                        <p>{new Date(row.createdAt).toLocaleDateString("ar-EG")}</p>
                        <p className="text-xs">{new Date(row.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</p>
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <Link href={`/dashboard/orders/${row.id}`} className="p-1.5 hover:bg-surface-container-highest rounded transition-all text-on-surface-variant" title="عرض التفاصيل">
                          <MaterialIcon icon="visibility" className="text-[20px]" />
                        </Link>
                        <select value="" onChange={(e) => { if (e.target.value) { updateStatus(row.id, e.target.value); } }} className="select text-xs py-1.5 min-w-16">
                          <option value="" disabled>تغيير...</option>
                          {statuses.map((s) => (<option key={s} value={s}>{statusLabels[s]}</option>))}
                        </select>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 flex items-center justify-between bg-surface-container-low/30 border-t border-outline-variant/40">
            <span className="text-sm text-on-surface-variant">عرض {orders.length} من أصل {total.toLocaleString("ar-EG")} طلب</span>
            <div className="pagination mb-0 pb-0">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="pagination-btn">
                <MaterialIcon icon="chevron_right" className="text-[18px]" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let p: number;
                if (totalPages <= 5) p = i + 1;
                else if (page <= 3) p = i + 1;
                else if (page >= totalPages - 2) p = totalPages - 4 + i;
                else p = page - 2 + i;
                return (
                  <button key={p} onClick={() => setPage(p)} className={`pagination-btn ${page === p ? "pagination-btn-active" : ""}`}>
                    {p.toLocaleString("ar-EG")}
                  </button>
                );
              })}
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="pagination-btn">
                <MaterialIcon icon="chevron_left" className="text-[18px]" />
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6">
          <div className="flex justify-between items-center mb-6">
            <h4 className="font-headline text-2xl font-bold text-on-surface">الأكثر مبيعاً</h4>
            <button className="text-primary text-sm font-bold hover:underline">عرض الكل</button>
          </div>
          <div className="space-y-4">
            {mostSelling.length === 0 && loading === false && (
              <p className="text-sm text-on-surface-variant text-center py-8">لا توجد بيانات كافية</p>
            )}
            {mostSelling.map((product, idx) => {
              const maxTotal = mostSelling.length > 0 ? mostSelling[0].total : 1;
              const pct = Math.round((product.total / maxTotal) * 100);
              return (
                <div key={product.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-surface-container-low transition-all">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-lg ${idx === 0 ? 'bg-primary-container' : idx === 1 ? 'bg-secondary-container' : 'bg-surface-container'} flex items-center justify-center overflow-hidden`}>
                      <DashboardImage src={product.imageUrl} className="w-full h-full" icon="inventory_2" />
                    </div>
                    <div>
                      <p className="font-bold text-on-surface">{product.name}</p>
                      <p className="text-xs text-on-surface-variant">{product.qty} قطعة</p>
                    </div>
                  </div>
                  <div className="text-left">
                    <p className="font-bold text-primary">{product.total.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</p>
                    <div className="w-24 h-1.5 bg-surface-container rounded-full mt-1">
                      <div className="bg-primary h-full rounded-full transition-all" style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-6">
          <h4 className="font-headline text-2xl font-bold text-on-surface mb-6">آخر النشاطات</h4>
          <div className="relative space-y-6 before:absolute before:right-[15px] before:top-2 before:bottom-2 before:w-[2px] before:bg-outline-variant/40">
            {recentActivities.length === 0 && loading === false && (
              <p className="text-sm text-on-surface-variant text-center py-8">لا توجد نشاطات</p>
            )}
            {recentActivities.map((order) => {
              const isDelivered = order.status === "DELIVERED";
              const isCancelled = order.status === "CANCELLED" || order.status === "REJECTED";
              const isPending = order.status === "PENDING";
              const iconBg = isDelivered ? "bg-success-light text-success" : isCancelled ? "bg-danger-light text-danger" : isPending ? "bg-warning-light text-warning" : "bg-info-light text-info";
              const icon = isDelivered ? "check" : isCancelled ? "close" : isPending ? "notifications" : "local_shipping";
              return (
                <div key={order.id} className="relative pr-10">
                  <div className={`absolute right-0 top-1 w-8 h-8 rounded-full ${iconBg} flex items-center justify-center z-10 border-2 border-white`}>
                    <MaterialIcon icon={icon} className="text-[18px]" />
                  </div>
                  <p className="text-sm font-bold text-on-surface">{statusLabels[order.status] || "غير معروف"} - {order.orderNumber}</p>
                  <p className="text-xs text-on-surface-variant mt-0.5">{order.user?.name} • {new Date(order.createdAt).toLocaleString("ar-EG")}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
