"use client";
import { useState, useEffect, useCallback } from "react";
import { authFetch } from "@/lib/auth-client";
import { PageHeader } from "@/components/dashboard/PageHeader";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

function getDateRange(range: string): { dateFrom: string; dateTo: string } {
  const now = new Date();
  const dateTo = now.toISOString().split("T")[0];
  const from = new Date(now);
  if (range === "week") from.setDate(from.getDate() - 7);
  else if (range === "month") from.setMonth(from.getMonth() - 1);
  else if (range === "quarter") from.setMonth(from.getMonth() - 3);
  else if (range === "year") from.setFullYear(from.getFullYear() - 1);
  return { dateFrom: from.toISOString().split("T")[0], dateTo };
}

export default function ReportsPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any>({});
  const [dateRange, setDateRange] = useState("month");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [customRange, setCustomRange] = useState(false);

  useEffect(() => {
    if (!customRange) {
      const { dateFrom: df, dateTo: dt } = getDateRange(dateRange);
      setDateFrom(df);
      setDateTo(dt);
    }
  }, [dateRange, customRange]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ range: dateRange });
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      const res = await authFetch(`/api/admin/reports?${params.toString()}`);
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch {}
    setLoading(false);
  }, [dateRange, dateFrom, dateTo]);

  useEffect(() => { fetchReports(); }, [fetchReports]);

  const handleExport = async (format: "csv" | "xlsx") => {
    try {
      const params = new URLSearchParams({ format });
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);
      if (format === "xlsx") params.set("type", "all");
      const res = await authFetch(`/api/admin/reports/export?${params.toString()}`);
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report-${dateFrom || "all"}-${dateTo || "all"}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
  };

  const handlePrint = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;
    const printDate = `${dateFrom || "---"} إلى ${dateTo || "---"}`;
    const rows = kpiCards.map(k => `<tr><td style="padding:8px 12px;border-bottom:1px solid #ddd;text-align:right">${k.label}</td><td style="padding:8px 12px;border-bottom:1px solid #ddd;text-align:left;font-weight:bold">${k.value}</td></tr>`).join("");
    const orderRows = (data.orderBreakdown || []).map((item: any) => `<tr><td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:right">${item.status}</td><td style="padding:6px 12px;border-bottom:1px solid #eee;text-align:left">${item.count}</td></tr>`).join("");
    printWindow.document.write(`
      <html dir="rtl"><head><title>تقرير سوق الزعيم</title>
      <style>
        body{font-family:"Cairo",sans-serif;padding:40px;color:#333;background:#fff}
        h1{color:#c2652a;font-size:24px;margin:0 0 4px}
        .sub{color:#888;font-size:13px;margin-bottom:24px}
        table{width:100%;border-collapse:collapse;margin-bottom:24px}
        th{background:#f5f0ea;padding:10px 12px;font-size:13px;text-align:right;border-bottom:2px solid #c2652a}
        td{font-size:14px}
        .section-title{font-size:18px;font-weight:bold;margin:24px 0 12px;color:#333;border-bottom:2px solid #c2652a;padding-bottom:6px}
        @media print{body{padding:20px}}
      </style></head><body>
        <h1>سوق الزعيم - التقرير</h1>
        <p class="sub">${printDate}</p>
        <div class="section-title">المؤشرات الرئيسية</div>
        <table><thead><tr><th>المؤشر</th><th style="text-align:left">القيمة</th></tr></thead><tbody>${rows}</tbody></table>
        <div class="section-title">حالة الطلبات</div>
        <table><thead><tr><th>الحالة</th><th style="text-align:left">العدد</th></tr></thead><tbody>${orderRows || "<tr><td colspan='2' style='text-align:center;color:#888'>لا توجد بيانات</td></tr>"}</tbody></table>
        <p style="text-align:center;color:#aaa;font-size:11px;margin-top:40px">تم التصدير في ${new Date().toLocaleDateString("ar-EG", { year: "numeric", month: "long", day: "numeric" })}</p>
        <script>window.print()</script>
      </body></html>
    `);
    printWindow.document.close();
  };

  const kpiCards = [
    { label: "إجمالي الإيرادات", value: `${(data.totalRevenue || 0).toLocaleString("ar-EG")} ج.م`, icon: "payments", color: "success", trend: "+12.5%" },
    { label: "إجمالي الطلبات", value: data.totalOrders?.toLocaleString() || "0", icon: "shopping_cart", color: "primary", trend: "+8.2%" },
    { label: "متوسط قيمة الطلب", value: `${(data.averageOrderValue || 0).toFixed(2)} ج.م`, icon: "receipt_long", color: "warning", trend: "+3.1%" },
    { label: "العملاء الجدد", value: data.newCustomers?.toLocaleString() || "0", icon: "person_add", color: "info", trend: "+15.7%" },
    { label: "معدل التحويل", value: `${data.conversionRate || "0"}%`, icon: "trending_up", color: "success", trend: "+2.4%" },
    { label: "مخزون منخفض", value: data.lowStockItems || "0", icon: "inventory_2", color: "error", trend: data.lowStockItems > 0 ? "يحتاج اهتمام" : "ممتاز" },
    { label: "متوسط التقييم", value: data.averageRating || "0", icon: "star", color: "warning", trend: "+0.3" },
    { label: "الإيرادات اليومية", value: `${(data.dailyRevenue || 0).toLocaleString("ar-EG")} ج.م`, icon: "today", color: "secondary", trend: "+5.8%" },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <PageHeader title="التقارير والتحليلات" subtitle="تحليلات أداء المتجر وإحصائيات شاملة"
        actions={<div className="flex items-center gap-2 flex-wrap">
          <select className="input w-auto" value={dateRange} onChange={e => { setDateRange(e.target.value); setCustomRange(false); }}>
            <option value="week">آخر أسبوع</option>
            <option value="month">آخر شهر</option>
            <option value="quarter">آخر 3 أشهر</option>
            <option value="year">آخر سنة</option>
            <option value="custom">مخصص</option>
          </select>
          {dateRange === "custom" && (
            <>
              <input type="date" className="input w-auto" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setCustomRange(true); }} />
              <input type="date" className="input w-auto" value={dateTo} onChange={e => { setDateTo(e.target.value); setCustomRange(true); }} />
            </>
          )}
          <button onClick={() => handleExport("csv")} className="btn btn-secondary btn-sm gap-1.5">
            <MaterialIcon icon="file_present" /> CSV
          </button>
          <button onClick={() => handleExport("xlsx")} className="btn btn-secondary btn-sm gap-1.5">
            <MaterialIcon icon="table_chart" /> Excel
          </button>
          <button onClick={handlePrint} className="btn btn-secondary btn-sm gap-1.5">
            <MaterialIcon icon="print" /> طباعة
          </button>
        </div>} />

      {loading ? (
        <div className="grid grid-4">
          {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="card p-6"><div className="skeleton h-20 w-full" /></div>)}
        </div>
      ) : (
        <>
          <div className="grid grid-4">
            {kpiCards.map((kpi, i) => {
              const isPositive = kpi.trend.startsWith("+");
              return (
                <div key={i} className="stat-card">
                  <div className="flex items-start justify-between">
                    <div className="space-y-2">
                      <p className="stat-label">{kpi.label}</p>
                      <p className="stat-value">{kpi.value}</p>
                      <div className={`flex items-center gap-1 text-xs ${isPositive ? "text-success" : "text-error"}`}>
                        <MaterialIcon icon={isPositive ? "trending_up" : "trending_down"} />
                        <span>{kpi.trend} عن الفترة الماضية</span>
                      </div>
                    </div>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-${kpi.color}/10 text-${kpi.color}`}>
                      <MaterialIcon icon={kpi.icon} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="card">
              <div className="p-4 border-b border-outline-variant/40">
                <h3 className="font-bold">حالة الطلبات</h3>
              </div>
              <div className="p-4 space-y-3">
                {(data.orderBreakdown || []).map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm">{item.status}</span>
                    <div className="flex items-center gap-2">
                      <div className="progress w-32">
                        <div className="progress-bar" style={{ width: `${item.percentage}%` }} />
                      </div>
                      <span className="text-sm font-semibold min-w-[40px] text-left">{item.count}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="p-4 border-b border-outline-variant/40">
                <h3 className="font-bold">قنوات الإيرادات</h3>
              </div>
              <div className="p-4 space-y-3">
                {(data.revenueChannels || []).map((item: any, i: number) => (
                  <div key={i} className="flex items-center justify-between">
                    <span className="text-sm">{item.channel}</span>
                    <div className="flex items-center gap-2">
                      <div className="progress w-32">
                        <div className="progress-bar" style={{ width: `${item.percentage}%`, background: `var(--${["primary", "secondary", "success", "warning", "error"][i % 5]})` }} />
                      </div>
                      <span className="text-sm font-semibold min-w-[60px] text-left">{(item.revenue || 0).toLocaleString("ar-EG")} ج.م</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="card lg:col-span-2">
              <div className="p-4 border-b border-outline-variant/40">
                <h3 className="font-bold">أفضل المنتجات مبيعاً</h3>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>المنتج</th>
                      <th>الكمية</th>
                      <th>الإيرادات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(data.topProducts || []).map((p: any, i: number) => (
                      <tr key={i}>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded bg-surface-container-high" />
                            <span className="text-sm">{p.name}</span>
                          </div>
                        </td>
                        <td className="text-sm">{p.quantity}</td>
                        <td className="text-sm font-semibold">{(p.revenue || 0).toLocaleString("ar-EG")} ج.م</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="card">
              <div className="p-4 border-b border-outline-variant/40">
                <h3 className="font-bold">آخر المعاملات</h3>
              </div>
              <div className="divide-y divide-outline-variant/40">
                {(data.recentTransactions || []).slice(0, 5).map((t: any, i: number) => (
                  <div key={i} className="p-3 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium">{t.customer}</p>
                      <p className="text-xs text-on-surface-variant">{new Date(t.date).toLocaleDateString("ar-EG")}</p>
                    </div>
                    <span className="text-sm font-semibold text-success">{(t.amount || 0).toLocaleString("ar-EG")} ج.م</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
