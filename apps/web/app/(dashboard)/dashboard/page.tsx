"use client";
import { AlertTriangleIcon } from "@/components/ui/icons"

import { useState, useEffect, useMemo, lazy, Suspense } from "react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/shared";
import { authFetch } from "@/lib/auth-client";

const DailySalesChart = lazy(() => import("@/components/shared/DashboardCharts").then((m) => ({ default: m.DailySalesChart })));
const StatusDonutChart = lazy(() => import("@/components/shared/DashboardCharts").then((m) => ({ default: m.StatusDonutChart })));
const PaymentChart = lazy(() => import("@/components/shared/DashboardCharts").then((m) => ({ default: m.PaymentChart })));

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

function Trend({ value, vs, label }: { value: number; vs: number; label?: string }) {
  if (!vs) return <span className="text-xs text-on-surface-variant">—</span>;
  const pct = ((value - vs) / vs) * 100;
  const isUp = pct >= 0;
  return (
    <span className={`text-xs flex items-center gap-0.5 font-bold ${isUp ? "stat-trend up" : "stat-trend down"}`}>
      <MaterialIcon icon={isUp ? "trending_up" : "trending_down"} /> {Math.abs(pct).toFixed(0)}%
    </span>
  );
}

export default function DashboardHome() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [lowStockProducts, setLowStockProducts] = useState<any[]>([]);
  const [expiringBatches, setExpiringBatches] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);

  async function fetchData(showLoader = false) {
    if (showLoader) setLoading(true);
    setError(null);
    try {
      const [dashboardRes, lowStockRes] = await Promise.all([
        authFetch("/api/admin/dashboard"),
        authFetch("/api/admin/products?lowStock=true&limit=5"),
      ]);
      if (!dashboardRes.ok) throw new Error("فشل تحميل التقارير");
      const d = await dashboardRes.json();
      if (d.success) {
        setData(d.data);
        setLowStockProducts(d.data.lowStockProducts || []);
      }
      if (lowStockRes.ok) {
        const ls = await lowStockRes.json();
        if (ls.success && ls.data?.products?.length > 0) {
          setLowStockProducts(ls.data.products);
        }
      }
    } catch (err: any) {
      if (showLoader) setError(err.message || "حدث خطأ أثناء تحميل البيانات");
    }
    if (showLoader) setLoading(false);
    setLastUpdate(new Date());
  }

  useEffect(() => { fetchData(true); const interval = setInterval(() => fetchData(), 60000); return () => clearInterval(interval); }, []);

  useEffect(() => {
    authFetch("/api/admin/inventory/batches?expiringSoon=true&limit=10")
      .then(r => r.json()).then(d => { if (d.success) setExpiringBatches(d.data.batches); })
      .catch(() => {});
  }, []);

  const avgOrderValue = data?.summary?.totalOrders ? (data.summary.totalRevenue / data.summary.totalOrders) : 0;

  const dailySales = useMemo(() => {
    if (!data?.dailySales) return null;
    const sorted = [...data.dailySales].sort((a: any, b: any) => a.date.localeCompare(b.date));
    return { labels: sorted.map((d: any) => { const dt = new Date(d.date); return `${dt.getDate()}/${dt.getMonth() + 1}`; }), revenue: sorted.map((d: any) => d.revenue || 0) };
  }, [data?.dailySales]);

  const statusChartData = useMemo(() => {
    if (!data?.ordersByStatus) return null;
    const labels: Record<string, string> = {
      PENDING: "قيد الانتظار", ACCEPTED: "مقبول", PREPARING: "قيد التحضير",
      READY: "جاهز", OUT_FOR_DELIVERY: "قيد التوصيل", DELIVERED: "مكتمل",
      CANCELLED: "ملغي", REJECTED: "مرفوض", RETURNED: "مرتجع",
    };
    return { labels: data.ordersByStatus.map((s: any) => labels[s.status] || "غير معروف"), data: data.ordersByStatus.map((s: any) => s._count) };
  }, [data?.ordersByStatus]);

  const paymentChartData = useMemo(() => {
    if (!data?.ordersByPayment) return null;
    const labels: Record<string, string> = {
      CASH_ON_DELIVERY: "الدفع عند الاستلام", CARD: "بطاقة ائتمان", WALLET: "محفظة", BANK_TRANSFER: "تحويل بنكي", CREDIT: "آجل",
    };
    return { labels: data.ordersByPayment.map((s: any) => labels[s.paymentMethod] || "غير معروف"), data: data.ordersByPayment.map((s: any) => s._sum?.totalAmount || 0) };
  }, [data?.ordersByPayment]);

  if (loading) {
    return (
      <div className="space-y-6" dir="rtl">
        <Skeleton className="h-8 w-72" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, i) => (<Skeleton key={i} className="h-32 rounded-xl" />))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20" dir="rtl">
        <div className="text-6xl mb-4 opacity-30"><AlertTriangleIcon size={24} className="inline-block align-middle" /></div>
        <h2 className="font-headline text-2xl font-bold text-on-surface mb-2">حدث خطأ</h2>
        <p className="text-on-surface-variant mb-6">{error}</p>
        <button onClick={() => fetchData(true)} className="btn btn-primary">إعادة المحاولة</button>
      </div>
    );
  }

  const totalOrders = data?.summary?.totalOrders || 0;

  return (
    <div className="space-y-8" dir="rtl">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="page-title">نظرة عامة على المتجر</h2>
          <p className="page-subtitle">أهلاً بك مجدداً، إليك ملخص أداء اليوم</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-on-surface-variant">آخر تحديث: {lastUpdate.toLocaleTimeString("ar-EG")}</span>
          <button onClick={() => fetchData(true)} className="btn btn-ghost btn-sm">
            <MaterialIcon icon="refresh" /> تحديث
          </button>
        </div>
      </div>

      {lowStockProducts.length > 0 && (
        <div className="alert alert-warning animate-slide-up">
          <div className="flex items-start gap-3">
            <span className="text-xl"><AlertTriangleIcon size={24} className="inline-block align-middle" /></span>
            <div className="flex-1">
              <strong className="block mb-1 text-sm">مخزون منخفض — {lowStockProducts.length} منتج على وشك النفاد</strong>
              <div className="flex flex-wrap gap-2 mt-2">
                {lowStockProducts.map((p: any) => (
                  <Link key={p.id} href={`/dashboard/products/${p.id}/edit`}
                    className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 bg-surface-container-low/60 rounded-full hover:bg-surface-container-low transition-colors text-on-surface">
                    <span>{p.name}</span>
                    <span className="font-bold text-danger">({p.stock})</span>
                  </Link>
                ))}
              </div>
            </div>
            <Link href="/dashboard/products?status=low" className="btn btn-sm bg-surface-container-low/80">عرض الكل</Link>
          </div>
        </div>
      )}

      {expiringBatches.length > 0 && (
        <div className="alert alert-danger animate-slide-up">
          <div className="flex items-start gap-3">
            <span className="text-xl"><AlertTriangleIcon size={24} className="inline-block align-middle" /></span>
            <div className="flex-1">
              <strong className="block mb-1 text-sm">منتجات على وشك انتهاء الصلاحية — {expiringBatches.length} باتش</strong>
              <div className="flex flex-wrap gap-2 mt-2">
                {expiringBatches.map((b: any) => {
                  const daysLeft = Math.ceil((new Date(b.expiryDate).getTime() - Date.now()) / 86400000);
                  return (
                    <Link key={b.id} href="/dashboard/inventory/batches"
                      className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 bg-surface-container-low/60 rounded-full hover:bg-surface-container-low transition-colors text-on-surface">
                      <span>{b.product?.name}</span>
                      <span className={`font-bold ${daysLeft <= 7 ? "text-danger" : "text-warning"}`}>{daysLeft <= 0 ? "منتهية!" : `${daysLeft} يوم`}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
            <Link href="/dashboard/inventory/batches" className="btn btn-sm bg-surface-container-low/80">عرض الكل</Link>
          </div>
        </div>
      )}

      <div className="stat-grid">
        <div className="stat-card">
          <div className="flex justify-between items-start">
            <span className="stat-label">مبيعات اليوم</span>
            <div className="stat-icon"><MaterialIcon icon="payments" /></div>
          </div>
          <div className="flex items-end justify-between">
            <span className="stat-value">{(data?.summary?.todaySales || 0).toLocaleString("ar-EG")} ج.م</span>
            <Trend value={data?.summary?.todaySales || 0} vs={data?.summary?.yesterdaySales || 0} />
          </div>
          <div className="stat-accent stat-accent-amber" />
        </div>

        <div className="stat-card">
          <div className="flex justify-between items-start">
            <span className="stat-label">طلبات قيد الانتظار</span>
            <div className="stat-icon" style={{ background: "color-mix(in srgb, var(--tertiary) 10%, transparent)", color: "var(--tertiary)" }}><MaterialIcon icon="pending_actions" /></div>
          </div>
          <div className="flex items-end justify-between">
            <span className="stat-value">{(data?.summary?.pending || 0).toLocaleString("ar-EG")}</span>
            <span className="text-xs text-secondary flex items-center gap-0.5"><MaterialIcon icon="horizontal_rule" /> 0%</span>
          </div>
          <div className="stat-accent" style={{ background: "var(--tertiary)", opacity: 0.25 }} />
        </div>

        <div className="stat-card">
          <div className="flex justify-between items-start">
            <span className="stat-label">طلبات نشطة</span>
            <div className="stat-icon" style={{ background: "color-mix(in srgb, var(--secondary) 10%, transparent)", color: "var(--secondary)" }}><MaterialIcon icon="local_shipping" /></div>
          </div>
          <div className="flex items-end justify-between">
            <span className="stat-value">{(data?.summary?.delivering || 0).toLocaleString("ar-EG")}</span>
            <span className="stat-trend up"><MaterialIcon icon="trending_up" /> 5%</span>
          </div>
          <div className="stat-accent" style={{ background: "var(--secondary)", opacity: 0.25 }} />
        </div>

        <div className="stat-card">
          <div className="flex justify-between items-start">
            <span className="stat-label">تم التوصيل</span>
            <div className="stat-icon" style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}><MaterialIcon icon="task_alt" /></div>
          </div>
          <div className="flex items-end justify-between">
            <span className="stat-value">{(data?.summary?.delivered || 0).toLocaleString("ar-EG")}</span>
            <Trend value={data?.summary?.delivered || 0} vs={data?.summary?.lastMonthDelivered || 0} />
          </div>
          <div className="stat-accent stat-accent-green" />
        </div>

        <div className="stat-card">
          <div className="flex justify-between items-start">
            <span className="stat-label">إجمالي الإيرادات</span>
            <div className="stat-icon"><MaterialIcon icon="account_balance_wallet" /></div>
          </div>
          <div className="flex items-end justify-between">
            <span className="stat-value">{(data?.summary?.totalRevenue || 0).toLocaleString("ar-EG")} ج.م</span>
            <Trend value={data?.summary?.totalRevenue || 0} vs={data?.summary?.lastMonthRevenue || 0} />
          </div>
        </div>

        <div className="stat-card">
          <div className="flex justify-between items-start">
            <span className="stat-label">عملاء جدد</span>
            <div className="stat-icon"><MaterialIcon icon="person_add" /></div>
          </div>
          <div className="flex items-end justify-between">
            <span className="stat-value">{(data?.summary?.newCustomers || 0).toLocaleString("ar-EG")}</span>
            <span className="stat-trend down"><MaterialIcon icon="trending_down" /> 3%</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="flex justify-between items-start">
            <span className="stat-label">متوسط الطلب</span>
            <div className="stat-icon" style={{ background: "color-mix(in srgb, var(--secondary) 10%, transparent)", color: "var(--secondary)" }}><MaterialIcon icon="analytics" /></div>
          </div>
          <div className="flex items-end justify-between">
            <span className="stat-value">{avgOrderValue.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
            <Trend value={avgOrderValue} vs={data?.summary?.lastMonthAvgOrder || 0} />
          </div>
        </div>

        <div className="stat-card">
          <div className="flex justify-between items-start">
            <span className="stat-label">إجمالي الطلبات</span>
            <div className="stat-icon" style={{ background: "color-mix(in srgb, var(--tertiary) 10%, transparent)", color: "var(--tertiary)" }}><MaterialIcon icon="receipt_long" /></div>
          </div>
          <div className="flex items-end justify-between">
            <span className="stat-value">{totalOrders.toLocaleString("ar-EG")}</span>
            <Trend value={totalOrders} vs={data?.summary?.lastMonthOrders || 0} />
          </div>
        </div>
      </div>

      {dailySales && (
        <div className="card p-8">
          <h3 className="font-headline text-2xl font-bold mb-6">اتجاه المبيعات اليومي</h3>
          <div className="h-64">
            <Suspense fallback={<div className="h-48 bg-surface-container rounded-xl animate-pulse" />}>
              <DailySalesChart labels={dailySales.labels.slice(-14)} revenue={dailySales.revenue.slice(-14)} />
            </Suspense>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {statusChartData && (
          <div className="card p-8">
            <h3 className="font-headline text-2xl font-bold mb-6">حالة الطلبات</h3>
            <div className="h-72">
              <Suspense fallback={<div className="h-48 bg-surface-container rounded-xl animate-pulse" />}>
                <StatusDonutChart labels={statusChartData.labels} data={statusChartData.data} />
              </Suspense>
            </div>
          </div>
        )}
        {paymentChartData && (
          <div className="card p-8">
            <h3 className="font-headline text-2xl font-bold mb-6">العوائد حسب الدفع</h3>
            <div className="h-72">
              <Suspense fallback={<div className="h-48 bg-surface-container rounded-xl animate-pulse" />}>
                <PaymentChart labels={paymentChartData.labels} data={paymentChartData.data} />
              </Suspense>
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 card p-8">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-headline text-2xl font-bold">النشاطات الأخيرة</h3>
            <Link href="/dashboard/audit-logs" className="text-primary text-sm font-bold underline underline-offset-4">عرض الكل</Link>
          </div>
          <RecentActivity />
        </div>

        <div className="card p-8">
          <h3 className="font-headline text-2xl font-bold mb-6">إجراءات سريعة</h3>
          <div className="grid grid-cols-2 gap-4">
            <Link href="/dashboard/products/create" className="flex flex-col items-center justify-center p-4 rounded-xl border border-outline-variant/40 hover:bg-primary-container/10 hover:border-primary transition-all group">
              <span className="material-symbols-outlined text-primary text-3xl mb-2 group-hover:scale-110 transition-transform">post_add</span>
              <span className="text-xs font-bold text-on-surface">إضافة منتج</span>
            </Link>
            <Link href="/dashboard/orders" className="flex flex-col items-center justify-center p-4 rounded-xl border border-outline-variant/40 hover:bg-primary-container/10 hover:border-primary transition-all group">
              <span className="material-symbols-outlined text-primary text-3xl mb-2 group-hover:scale-110 transition-transform">inventory_2</span>
              <span className="text-xs font-bold text-on-surface">الطلبات</span>
            </Link>
            <Link href="/dashboard/coupons" className="flex flex-col items-center justify-center p-4 rounded-xl border border-outline-variant/40 hover:bg-primary-container/10 hover:border-primary transition-all group">
              <span className="material-symbols-outlined text-primary text-3xl mb-2 group-hover:scale-110 transition-transform">confirmation_number</span>
              <span className="text-xs font-bold text-on-surface">كوبون جديد</span>
            </Link>
            <Link href="/dashboard/customers" className="flex flex-col items-center justify-center p-4 rounded-xl border border-outline-variant/40 hover:bg-primary-container/10 hover:border-primary transition-all group">
              <span className="material-symbols-outlined text-primary text-3xl mb-2 group-hover:scale-110 transition-transform">groups</span>
              <span className="text-xs font-bold text-on-surface">العملاء</span>
            </Link>
          </div>
          <AIInsightsCard />
        </div>
      </div>
    </div>
  );
}

function RecentActivity() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authFetch("/api/admin/audit-logs?limit=5")
      .then((r) => r.json())
      .then((d) => { if (d.success) setLogs(d.data.logs || []); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-32" />;
  if (logs.length === 0) return <p className="text-sm text-on-surface-variant text-center py-4">لا توجد نشاطات حديثة</p>;

  const actionLabels: Record<string, string> = {
    ORDER_CREATED: "طلب جديد", ORDER_STATUS_CHANGED: "تغيرت حالة الطلب",
    ORDER_BRANCH_ASSIGNED: "تعيين فرع", ORDER_DELIVERY_ASSIGNED: "تعيين مندوب",
    ORDER_PAYMENT_UPDATED: "تحديث الدفعة", INVENTORY_ADJUSTED: "تعديل مخزون",
    INVENTORY_TRANSFERRED: "تحويل مخزون", B2B_APPROVED: "اعتماد جملة",
    B2B_REJECTED: "رفض جملة", USER_CREATED: "مستخدم جديد",
  };

  const actionIcons: Record<string, string> = {
    ORDER_CREATED: "shopping_bag", ORDER_STATUS_CHANGED: "swap_horiz",
    ORDER_BRANCH_ASSIGNED: "store", ORDER_DELIVERY_ASSIGNED: "local_shipping",
    INVENTORY_ADJUSTED: "inventory", B2B_APPROVED: "check_circle",
    USER_CREATED: "person_add",
  };

  return (
    <div className="space-y-4">
      {logs.map((log: any, idx: number) => {
        const icon = actionIcons[log.action] || "notifications";
        return (
          <div key={log.id || idx} className="flex items-center gap-4 p-4 hover:bg-surface-container-low rounded-xl transition-colors cursor-pointer border-b border-outline-variant/10">
            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center">
              <MaterialIcon icon={icon} />
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold">{actionLabels[log.action] || "غير معروف"}</p>
              <p className="text-xs text-secondary">{log.user?.name || "النظام"}</p>
            </div>
            <div className="text-left">
              <p className="text-xs text-secondary">{new Date(log.createdAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</p>
              <p className="text-[10px] text-secondary">{new Date(log.createdAt).toLocaleDateString("ar-EG")}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function AIInsightsCard() {
  const [insights, setInsights] = useState<{ summary: string; recommendations: string[] } | null>(null);
  const [loading, setLoading] = useState(false);

  const generate = async () => {
    setLoading(true);
    try {
      const res = await authFetch("/api/admin/ai/sales-insights");
      const d = await res.json();
      if (d.success) setInsights(d.data.insights);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  return (
    <div className="mt-8">
      <button onClick={generate} disabled={loading} className="w-full btn btn-primary">
        {loading ? <span className="spinner spinner-sm" /> : <><MaterialIcon icon="psychology" /> توليد تحليلات</>}
      </button>
      {insights && (
        <div className="mt-4 p-4 bg-surface-container-low rounded-xl text-sm space-y-2">
          <p className="text-on-surface-variant leading-relaxed">{insights.summary}</p>
          {insights.recommendations.length > 0 && (
            <div>
              <p className="text-xs font-bold text-on-surface-variant mb-1.5">التوصيات:</p>
              <ul className="space-y-1">
                {insights.recommendations.map((r, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-on-surface-variant">
                    <span className="text-primary mt-0.5 shrink-0">•</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
