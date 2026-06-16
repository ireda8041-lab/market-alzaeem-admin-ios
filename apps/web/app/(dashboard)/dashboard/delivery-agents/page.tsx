"use client";

import { useState, useEffect, useCallback } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import { ConfirmDialog } from "@/components/dashboard/Modal";
import Pagination from "@/components/dashboard/Pagination";

const AGENT_COLORS = ["#c2652a", "#2a7c6f", "#6b4c9a", "#c0392b", "#2c6e9c", "#8c6a3c", "#3a7c3a", "#9a4c6a"];

function getColor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return AGENT_COLORS[Math.abs(hash) % AGENT_COLORS.length];
}

function Icon({ name, className = "" }: { name: string; className?: string }) {
  return <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1, verticalAlign: "middle" }}>{name}</span>;
}

interface DeliveryAgent {
  id: number;
  name: string;
  phone: string | null;
  email: string | null;
  isActive: boolean;
  branchId: number | null;
  branch: { id: number; name: string } | null;
  createdAt: string;
  totalOrders: number;
  totalRevenue: number;
  activeDeliveries: number;
  completedDeliveries: number;
  todayDeliveries: number;
  outstandingBalance: number;
}

interface Branch {
  id: number;
  name: string;
}

interface Zone {
  id: number;
  name: string;
}

export default function DeliveryAgentsPage() {
  const { addToast } = useToast();
  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [pageSize] = useState(20);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);

  const [showForm, setShowForm] = useState(false);
  const [editAgent, setEditAgent] = useState<DeliveryAgent | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", password: "", branchId: "", address: "", zoneId: "", isActive: true });

  const [deleteTarget, setDeleteTarget] = useState<DeliveryAgent | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [settleTarget, setSettleTarget] = useState<DeliveryAgent | null>(null);
  const [settleAmount, setSettleAmount] = useState("");
  const [settleNote, setSettleNote] = useState("");
  const [settling, setSettling] = useState(false);

  const fetchAgents = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (search) params.set("search", search);
      const res = await authFetch(`/api/admin/delivery-agents?${params}`);
      const data = await res.json();
      if (data.success) {
        setAgents(data.data.agents);
        setStats(data.data.stats);
        setTotal(data.data.pagination?.total || 0);
      }
    } catch { addToast("فشل تحميل المندوبين", "error"); }
    setLoading(false);
  }, [page, search, pageSize, addToast]);

  useEffect(() => { fetchAgents(); }, [fetchAgents]);

  useEffect(() => {
    Promise.all([
      authFetch("/api/admin/branches?limit=100").then(r => r.json()),
      authFetch("/api/admin/delivery-zones").then(r => r.json()),
    ]).then(([bData, zData]) => {
      if (bData.success) setBranches(bData.data.branches || []);
      if (zData.success) setZones(zData.data.zones || []);
    }).catch(() => {});
  }, []);

  function handleSearchKey(e: React.KeyboardEvent) {
    if (e.key === "Enter") { setPage(1); fetchAgents(); }
  }

  function handleSearchClick() { setPage(1); fetchAgents(); }

  function openAddModal() {
    setEditAgent(null);
    setForm({ name: "", phone: "", password: "", branchId: "", address: "", zoneId: "", isActive: true });
    setShowForm(true);
  }

  function openEditModal(agent: DeliveryAgent) {
    setEditAgent(agent);
    setForm({
      name: agent.name,
      phone: agent.phone || "",
      password: "",
      branchId: agent.branchId ? String(agent.branchId) : "",
      address: "",
      zoneId: "",
      isActive: agent.isActive,
    });
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const isEdit = !!editAgent;
      const body: Record<string, unknown> = { name: form.name, phone: form.phone };
      if (form.branchId) body.branchId = parseInt(form.branchId);
      if (!isEdit && form.password) body.password = form.password;
      if (isEdit && form.password) body.password = form.password;
      body.isActive = form.isActive;

      const res = await authFetch(
        isEdit ? `/api/admin/delivery-agents/${editAgent!.id}` : "/api/admin/delivery-agents",
        { method: isEdit ? "PUT" : "POST", body: JSON.stringify(body) }
      );
      const data = await res.json();
      if (data.success) {
        addToast(isEdit ? "تم تحديث المندوب" : "تم إضافة المندوب", "success");
        setShowForm(false);
        setEditAgent(null);
        fetchAgents();
      } else addToast(data.message || "فشل الحفظ", "error");
    } catch { addToast("فشل الحفظ", "error"); }
    setSaving(false);
  }

  async function handleToggle(agent: DeliveryAgent) {
    try {
      const res = await authFetch(`/api/admin/delivery-agents/${agent.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !agent.isActive }),
      });
      const data = await res.json();
      if (data.success) {
        addToast(data.message || (agent.isActive ? "تم إيقاف المندوب" : "تم تفعيل المندوب"), "success");
        fetchAgents();
      } else addToast(data.message || "فشل تغيير الحالة", "error");
    } catch { addToast("فشل تغيير الحالة", "error"); }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await authFetch(`/api/admin/delivery-agents/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        addToast("تم حذف المندوب", "success");
        setAgents(prev => prev.filter(a => a.id !== deleteTarget.id));
        setTotal(prev => prev - 1);
      } else addToast(data.message || "فشل الحذف", "error");
    } catch { addToast("فشل الحذف", "error"); }
    setDeleting(false);
    setDeleteTarget(null);
  }

  async function handleSettle(e: React.FormEvent) {
    e.preventDefault();
    if (!settleTarget || !settleAmount) return;
    setSettling(true);
    try {
      const res = await authFetch(`/api/admin/delivery-agents/${settleTarget.id}/settle`, {
        method: "POST",
        body: JSON.stringify({ amount: parseFloat(settleAmount), note: settleNote }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم تسوية العهدة بنجاح", "success");
        setSettleTarget(null);
        setSettleAmount("");
        setSettleNote("");
        fetchAgents();
      } else addToast(data.message || "فشل تسوية العهدة", "error");
    } catch { addToast("فشل تسوية العهدة", "error"); }
    setSettling(false);
  }

  function formatCurrency(amount: number) {
    return amount.toLocaleString("ar-EG", { minimumFractionDigits: 2 }) + " ج.م";
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="page-header flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-headline font-bold text-on-surface tracking-tight">إدارة المناديب</h1>
          <p className="text-on-surface-variant mt-2">إدارة مناديب التوصيل ومتابعة العهد والتسليمات اليومية</p>
        </div>
        <button onClick={openAddModal} className="btn btn-primary flex items-center gap-2">
          <Icon name="add_circle" />
          <span>إضافة مندوب</span>
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="stat-card">
            <div className="flex justify-between items-start">
              <div>
                <p className="stat-label">إجمالي المناديب</p>
                <p className="stat-value text-3xl font-headline font-bold">{stats.totalAgents}</p>
              </div>
              <div className="stat-icon bg-primary-fixed/20 text-primary">
                <Icon name="groups" />
              </div>
            </div>
            <div className="stat-accent stat-accent-amber" />
          </div>
          <div className="stat-card">
            <div className="flex justify-between items-start">
              <div>
                <p className="stat-label">المناديب النشطون</p>
                <p className="stat-value text-3xl font-headline font-bold">{stats.activeAgents}</p>
              </div>
              <div className="bg-green-100 text-green-700 w-12 h-12 rounded-xl flex items-center justify-center">
                <Icon name="check_circle" />
              </div>
            </div>
            <div className="stat-accent stat-accent-green" />
          </div>
          <div className="stat-card">
            <div className="flex justify-between items-start">
              <div>
                <p className="stat-label">إجمالي العهد</p>
                <p className="stat-value text-3xl font-headline font-bold tabular-nums">{formatCurrency(stats.totalOutstandingBalance || 0)}</p>
              </div>
              <div className="bg-amber-100 text-amber-700 w-12 h-12 rounded-xl flex items-center justify-center">
                <Icon name="account_balance_wallet" />
              </div>
            </div>
            <div className="stat-accent stat-accent-amber" />
          </div>
          <div className="stat-card">
            <div className="flex justify-between items-start">
              <div>
                <p className="stat-label">التسليمات اليوم</p>
                <p className="stat-value text-3xl font-headline font-bold">{stats.deliveredToday}</p>
              </div>
              <div className="bg-blue-100 text-blue-700 w-12 h-12 rounded-xl flex items-center justify-center">
                <Icon name="local_shipping" />
              </div>
            </div>
            <div className="stat-accent stat-accent-blue" />
          </div>
        </div>
      )}

      <div className="card bg-surface-container-low border border-outline-variant/40 rounded-2xl p-4 flex flex-wrap gap-4 items-center">
        <div className="flex-1 min-w-[200px] relative">
          <Icon name="search" className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant" />
          <input type="text" placeholder="بحث بالاسم أو الهاتف..." value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleSearchKey}
            className="input w-full pr-10 py-3 text-sm bg-surface border-outline-variant/60 rounded-xl" />
        </div>
        <button onClick={handleSearchClick} className="btn btn-primary flex items-center gap-2">
          <Icon name="search" />
          <span>بحث</span>
        </button>
        <button onClick={() => { setSearch(""); setPage(1); }} className="btn btn-secondary flex items-center gap-2">
          <Icon name="restart_alt" />
          <span>إعادة تعيين</span>
        </button>
      </div>

      {loading && agents.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="card p-6 rounded-2xl border border-outline-variant/20">
              <div className="flex items-center gap-4 mb-4">
                <div className="skeleton w-14 h-14 rounded-full" />
                <div className="space-y-2 flex-1">
                  <div className="skeleton h-5 w-32 rounded" />
                  <div className="skeleton h-4 w-24 rounded" />
                </div>
              </div>
              <div className="skeleton h-4 w-full rounded mb-2" />
              <div className="skeleton h-4 w-3/4 rounded mb-2" />
              <div className="flex gap-2 mt-4">
                <div className="skeleton h-8 w-20 rounded" />
                <div className="skeleton h-8 w-20 rounded" />
                <div className="skeleton h-8 w-20 rounded" />
              </div>
            </div>
          ))}
        </div>
      ) : agents.length === 0 ? (
        <div className="empty-state py-12">
          <div className="w-20 h-20 rounded-full bg-surface-container-high flex items-center justify-center mx-auto mb-4">
            <Icon name="groups" className="text-4xl text-on-surface-variant/40" />
          </div>
          <div className="empty-state-text text-xl font-headline font-bold">لا يوجد مناديب</div>
          <p className="text-on-surface-variant mt-2">لم يتم إضافة أي مندوب بعد. أضف مندوباً جديداً للبدء.</p>
          <button onClick={openAddModal} className="btn btn-primary mt-6 flex items-center gap-2 mx-auto">
            <Icon name="add_circle" />
            <span>إضافة مندوب</span>
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {agents.map((agent) => {
              const color = getColor(agent.name);
              return (
                <div key={agent.id} className="card bg-surface-container-lowest rounded-2xl border border-outline-variant/20 p-5 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="w-14 h-14 rounded-full flex items-center justify-center text-white font-bold text-xl shadow-sm"
                        style={{ backgroundColor: color }}>
                        {agent.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-on-surface text-lg">{agent.name}</p>
                        {agent.phone && (
                          <a href={`tel:${agent.phone}`} className="text-sm text-primary hover:underline flex items-center gap-1 mt-0.5" dir="ltr">
                            <Icon name="phone" className="text-xs" />
                            {agent.phone}
                          </a>
                        )}
                      </div>
                    </div>
                    <span className={`badge text-xs px-3 py-1 rounded-full font-bold ${agent.isActive ? "badge-success bg-green-100 text-green-700" : "badge-danger bg-red-100 text-red-700"}`}>
                      {agent.isActive ? "نشط" : "موقوف"}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2 mb-4">
                    {agent.branch && (
                      <span className="chip bg-surface-container-high text-on-surface-variant text-xs px-3 py-1 rounded-full font-medium">
                        <Icon name="store" className="text-xs ms-1" />
                        {agent.branch.name}
                      </span>
                    )}
                    <span className="chip bg-primary-fixed/20 text-primary text-xs px-3 py-1 rounded-full font-medium">
                      <Icon name="inventory_2" className="text-xs ms-1" />
                      {agent.todayDeliveries} تسليم اليوم
                    </span>
                  </div>
                  <div className="bg-surface-container-low rounded-xl p-3 mb-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-on-surface-variant">العهدة:</span>
                      <span className="font-bold text-primary tabular-nums">{formatCurrency(agent.outstandingBalance)}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-sm text-on-surface-variant">إجمالي التوصيل:</span>
                      <span className="font-semibold text-on-surface">{agent.completedDeliveries.toLocaleString("ar-EG")}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => openEditModal(agent)}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-primary/10 text-primary rounded-xl hover:bg-primary/20 transition-all text-sm font-bold">
                      <Icon name="edit" className="text-sm" />
                      تعديل
                    </button>
                    <button onClick={() => handleToggle(agent)}
                      className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl transition-all text-sm font-bold ${
                        agent.isActive
                          ? "bg-red-50 text-red-600 hover:bg-red-100"
                          : "bg-green-50 text-green-600 hover:bg-green-100"
                      }`}>
                      <Icon name={agent.isActive ? "block" : "check_circle"} className="text-sm" />
                      {agent.isActive ? "إيقاف" : "تفعيل"}
                    </button>
                    <button onClick={() => { setSettleTarget(agent); setSettleAmount(""); setSettleNote(""); }}
                      className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-amber-50 text-amber-700 rounded-xl hover:bg-amber-100 transition-all text-sm font-bold">
                      <Icon name="payments" className="text-sm" />
                      تسوية
                    </button>
                    <button onClick={() => setDeleteTarget(agent)}
                      className="w-10 h-10 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-xl transition-all">
                      <Icon name="delete" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <Pagination page={page} setPage={setPage} total={total} pageSize={pageSize} />
        </>
      )}

      {showForm && (
        <div className="modal-overlay" onClick={() => { setShowForm(false); setEditAgent(null); }}>
          <div className="modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">{editAgent ? "تعديل مندوب" : "إضافة مندوب"}</h3>
              <button onClick={() => { setShowForm(false); setEditAgent(null); }} className="btn btn-ghost btn-sm">
                <Icon name="close" />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">الاسم *</label>
                    <input type="text" required value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input" placeholder="الاسم الكامل" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">رقم الهاتف *</label>
                    <input type="tel" required value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      className="input" dir="ltr" placeholder="05xxxxxxxx" />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">{editAgent ? "الرقم السري (اتركه فارغاً إذا لم ترد التغيير)" : "الرقم السري *"}</label>
                    <input type="password" autoComplete={editAgent ? "off" : "new-password"}
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      className="input" placeholder={editAgent ? "اتركه فارغاً" : "******"}
                      required={!editAgent} minLength={editAgent ? 0 : 6} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">الفرع</label>
                    <select value={form.branchId}
                      onChange={(e) => setForm({ ...form, branchId: e.target.value })}
                      className="input">
                      <option value="">اختر الفرع</option>
                      {branches.map((b) => (
                        <option key={b.id} value={String(b.id)}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="form-group">
                    <label className="form-label">العنوان</label>
                    <input type="text" value={form.address}
                      onChange={(e) => setForm({ ...form, address: e.target.value })}
                      className="input" placeholder="عنوان المندوب" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">المنطقة</label>
                    <select value={form.zoneId}
                      onChange={(e) => setForm({ ...form, zoneId: e.target.value })}
                      className="input">
                      <option value="">اختر المنطقة</option>
                      {zones.map((z) => (
                        <option key={z.id} value={String(z.id)}>{z.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">حالة الحساب</label>
                  <div className="flex items-center gap-3 mt-1">
                    <button type="button" onClick={() => setForm({ ...form, isActive: true })}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${form.isActive ? "bg-green-100 text-green-700 border-2 border-green-300" : "bg-surface-container-high text-on-surface-variant border-2 border-transparent"}`}>
                      <Icon name="check_circle" className="text-sm ms-1" />
                      نشط
                    </button>
                    <button type="button" onClick={() => setForm({ ...form, isActive: false })}
                      className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${!form.isActive ? "bg-red-100 text-red-700 border-2 border-red-300" : "bg-surface-container-high text-on-surface-variant border-2 border-transparent"}`}>
                      <Icon name="block" className="text-sm ms-1" />
                      موقوف
                    </button>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => { setShowForm(false); setEditAgent(null); }} className="btn btn-secondary">إلغاء</button>
                <button type="submit" disabled={saving} className="btn btn-primary flex items-center gap-2">
                  {saving && <span className="spinner spinner-sm spinner-white" />}
                  {editAgent ? "حفظ التغييرات" : "إضافة مندوب"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="حذف المندوب"
        message={`هل أنت متأكد من حذف المندوب "${deleteTarget?.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        loading={deleting}
      />

      {settleTarget && (
        <div className="modal-overlay" onClick={() => setSettleTarget(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">تسوية عهدة - {settleTarget.name}</h3>
              <button onClick={() => setSettleTarget(null)} className="btn btn-ghost btn-sm">
                <Icon name="close" />
              </button>
            </div>
            <form onSubmit={handleSettle}>
              <div className="modal-body space-y-4">
                <div className="bg-surface-container-low rounded-xl p-4 text-center">
                  <p className="text-sm text-on-surface-variant mb-1">العهدة الحالية</p>
                  <p className="text-3xl font-headline font-bold text-primary">{formatCurrency(settleTarget.outstandingBalance)}</p>
                  <p className="text-xs text-on-surface-variant mt-1">بتاريخ {new Date().toLocaleDateString("ar-EG")}</p>
                </div>
                <div className="form-group">
                  <label className="form-label">المبلغ المراد تسويته *</label>
                  <input type="number" required min={0} step={0.01} value={settleAmount}
                    onChange={(e) => setSettleAmount(e.target.value)}
                    className="input" placeholder="أدخل المبلغ" />
                </div>
                <div className="form-group">
                  <label className="form-label">ملاحظات</label>
                  <textarea value={settleNote}
                    onChange={(e) => setSettleNote(e.target.value)}
                    className="input h-24" placeholder="ملاحظات إضافية (اختياري)" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setSettleTarget(null)} className="btn btn-secondary">إلغاء</button>
                <button type="submit" disabled={settling || !settleAmount} className="btn btn-primary flex items-center gap-2">
                  {settling && <span className="spinner spinner-sm spinner-white" />}
                  <Icon name="check" />
                  تأكيد التسوية
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
