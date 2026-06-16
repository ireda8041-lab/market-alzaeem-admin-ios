"use client";
import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";
import Pagination from "@/components/dashboard/Pagination";
import { PageHeader } from "@/components/dashboard/PageHeader";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

const tierConfig: Record<string, { label: string; icon: string; color: string; min: number; max: number }> = {
  BRONZE: { label: "برونزية", icon: "emoji_events", color: "var(--tier-bronze)", min: 0, max: 999 },
  SILVER: { label: "فضية", icon: "workspace_premium", color: "var(--tier-silver)", min: 1000, max: 4999 },
  GOLD: { label: "ذهبية", icon: "verified", color: "var(--tier-gold)", min: 5000, max: 9999 },
  PLATINUM: { label: "بلاتينية", icon: "diamond", color: "var(--tier-platinum)", min: 10000, max: Infinity },
};

export default function LoyaltyPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize] = useState(10);
  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("");

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (search) params.set("search", search);
      if (tierFilter) params.set("tier", tierFilter);
      const res = await authFetch(`/api/admin/loyalty?${params}`);
      const data = await res.json();
      if (data.success) {
        setMembers(data.data.members);
        setTotal(data.data.total);
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, [page, search, tierFilter]);

  useEffect(() => { fetchMembers(); }, [fetchMembers]);

  const totalPoints = members.reduce((s, m) => s + (m.points || 0), 0);
  const tierCounts: Record<string, number> = {};
  members.forEach(m => { const t = m.tier || "BRONZE"; tierCounts[t] = (tierCounts[t] || 0) + 1; });

  const colorMap: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    secondary: "bg-secondary/10 text-secondary",
    warning: "bg-warning/10 text-warning",
    info: "bg-info/10 text-info",
  };
  const stats = [
    { label: "إجمالي الأعضاء", value: total, icon: "groups", color: "primary" },
    { label: "إجمالي النقاط", value: totalPoints.toLocaleString(), icon: "card_giftcard", color: "secondary" },
    { label: "الدرجة الذهبية", value: tierCounts["GOLD"] || 0, icon: "verified", color: "warning" },
    { label: "متوسط النقاط", value: members.length ? Math.round(totalPoints / members.length).toLocaleString() : "0", icon: "analytics", color: "info" },
  ];

  return (
    <div className="space-y-6" dir="rtl">
      <PageHeader title="برنامج الولاء" subtitle="إدارة أعضاء برنامج الولاء ونقاط المكافآت" />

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
            <input className="input w-full pr-10" placeholder="بحث عن عضو..." value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="input w-auto" value={tierFilter} onChange={e => { setTierFilter(e.target.value); setPage(1); }}>
            <option value="">جميع الدرجات</option>
            {Object.entries(tierConfig).map(([key, cfg]) => (
              <option key={key} value={key}>{cfg.label}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1,2,3,4,5].map(i => <div key={i} className="skeleton h-16 w-full" />)}
          </div>
        ) : members.length === 0 ? (
          <div className="empty-state p-12">
            <MaterialIcon icon="diamond" className="text-4xl text-outline" />
            <h4 className="font-semibold mt-2">لا يوجد أعضاء</h4>
            <p className="text-on-surface-variant">لم يتم تسجيل أي عضو في برنامج الولاء بعد</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>العضو</th>
                  <th>الدرجة</th>
                  <th>النقاط</th>
                  <th>تقدم المستوى</th>
                  <th>آخر نشاط</th>
                  <th>الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member: any) => {
                  const tier = tierConfig[member.tier || "BRONZE"];
                  const nextTier = Object.values(tierConfig).find(t => t.min > (member.points || 0));
                  const progress = nextTier ? ((member.points || 0) / nextTier.max) * 100 : 100;
                  return (
                    <tr key={member.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="avatar avatar-sm">{member.user?.name?.[0] || "?"}</div>
                          <div>
                            <p className="text-sm font-medium">{member.user?.name || "مستخدم"}</p>
                            <p className="text-xs text-on-surface-variant">{member.user?.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="chip" style={{ borderColor: tier.color, color: tier.color }}>
                          <MaterialIcon icon={tier.icon} /> {tier.label}
                        </span>
                      </td>
                      <td className="text-sm font-semibold">{member.points?.toLocaleString() || 0}</td>
                      <td>
                        <div className="flex items-center gap-2 min-w-[120px]">
                          <div className="progress flex-1">
                            <div className="progress-bar" style={{ width: `${Math.min(progress, 100)}%` }} />
                          </div>
                          <span className="text-xs text-on-surface-variant">{Math.round(progress)}%</span>
                        </div>
                      </td>
                      <td className="text-sm text-on-surface-variant">
                        {member.lastActivity ? new Date(member.lastActivity).toLocaleDateString("ar-EG") : "—"}
                      </td>
                      <td>
                        <Link href={`/dashboard/customers/${member.userId}`} className="btn btn-ghost btn-sm" title="عرض التفاصيل"><MaterialIcon icon="visibility" /></Link>
                      </td>
                    </tr>
                  );
                })}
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
    </div>
  );
}
