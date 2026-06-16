"use client";
import { CrownIcon, LockIcon } from "@/components/ui/icons"

import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import Modal from "@/components/dashboard/Modal";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { ButtonLoading } from "@/components/dashboard/ButtonLoading";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

const roleLabels: Record<string, string> = {
  SUPER_ADMIN: "مدير النظام", ADMIN: "مدير", MANAGER: "مشرف",
  BRANCH_MANAGER: "مدير فرع", ACCOUNTANT: "محاسب",
  INVENTORY_MANAGER: "مدير مخزون", DELIVERY_MANAGER: "مدير توصيل",
  DELIVERY_AGENT: "مندوب توصيل", SALES_REP: "مندوب مبيعات",
  CUSTOMER: "عميل", B2B_CUSTOMER: "عميل جملة",
};

const permissionSuffixLabels: Record<string, string> = {
  view: "عرض", create: "إضافة", update: "تعديل", delete: "حذف",
  manage: "إدارة", send: "إرسال", approve: "اعتماد", reject: "رفض",
  assign: "تعيين", adjust: "تعديل", export: "تصدير", import: "استيراد",
  toggle: "تفعيل", "read": "قراءة", write: "كتابة",
};

const moduleLabels: Record<string, string> = {
  products: "المنتجات", orders: "الطلبات", users: "المستخدمين",
  finance: "المالية", inventory: "المخزون", branches: "الفروع",
  coupons: "الكوبونات", settings: "الإعدادات", b2b: "الجملة",
  notifications: "الإشعارات", categories: "التصنيفات",
};

const allModules = ["products", "orders", "users", "finance", "inventory", "branches", "coupons", "settings", "b2b", "notifications", "categories"];

function groupByModule(perms: string[]): Record<string, string[]> {
  const grouped: Record<string, string[]> = {};
  for (const p of perms) {
    const mod = p.split(".")[0];
    if (!grouped[mod]) grouped[mod] = [];
    grouped[mod].push(p);
  }
  return grouped;
}

export default function RolesPage() {
  const [rolesData, setRolesData] = useState<any[]>([]);
  const [allPermissions, setAllPermissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editRole, setEditRole] = useState<string | null>(null);
  const [editPerms, setEditPerms] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [expandedRole, setExpandedRole] = useState<string | null>(null);
  const { addToast } = useToast();

  useEffect(() => { fetchRoles(); }, []);

  async function fetchRoles() {
    setLoading(true);
    const res = await authFetch("/api/admin/roles");
    const data = await res.json();
    if (data.success) {
      setRolesData(data.data.roles);
      setAllPermissions(data.data.allPermissions);
    }
    setLoading(false);
  }

  function openEdit(roleObj: any) {
    setEditRole(roleObj.role);
    setEditPerms([...roleObj.mergedPermissions]);
  }

  function togglePerm(perm: string) {
    setEditPerms(prev =>
      prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]
    );
  }

  function toggleModule(mod: string, modPerms: string[]) {
    const allOn = modPerms.every(p => editPerms.includes(p));
    if (allOn) {
      setEditPerms(prev => prev.filter(p => !modPerms.includes(p)));
    } else {
      setEditPerms(prev => {
        const set = new Set(prev);
        for (const p of modPerms) set.add(p);
        return [...set];
      });
    }
  }

  async function savePermissions() {
    if (!editRole) return;
    setSaving(true);
    try {
      const res = await authFetch("/api/admin/roles", {
        method: "PUT",
        body: JSON.stringify({ role: editRole, permissions: editPerms }),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم حفظ الصلاحيات بنجاح", "success");
        setEditRole(null);
        fetchRoles();
      } else {
        addToast("فشل في حفظ الصلاحيات", "error");
      }
    } catch {
      addToast("حدث خطأ في حفظ الصلاحيات", "error");
    }
    setSaving(false);
  }

  if (loading) {
    return (
      <div className="space-y-6" dir="rtl">
        <div className="page-header"><h2 className="page-title">الصلاحيات والأدوار</h2></div>
        <div className="space-y-4">
          {[1, 2, 3].map(i => <div key={i} className="card p-6"><div className="skeleton h-12 w-full" /></div>)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
        <div>
          <h2 className="font-headline text-4xl font-bold text-on-surface mb-2">الأدوار والصلاحيات</h2>
          <p className="text-on-surface-variant max-w-lg">قم بإدارة مستويات الوصول لموظفيك وضبط الصلاحيات الدقيقة لكل وحدة في النظام لضمان أمن البيانات وكفاءة العمل.</p>
        </div>
        <button className="btn btn-primary flex items-center gap-2">
          <MaterialIcon icon="add_moderator" />
          إنشاء دور جديد
        </button>
      </div>

      <div className="space-y-4">
        {rolesData.map((roleObj) => {
          const { role, mergedPermissions } = roleObj;
          const isExpanded = expandedRole === role;
          const grouped = groupByModule(mergedPermissions);
          const isSuper = role === "SUPER_ADMIN";
          const modulesUsed = Object.keys(grouped);
          const permCount = mergedPermissions.length;

          return (
            <div key={role} className="bg-surface-container-low rounded-xl border border-outline-variant/40 shadow-sm overflow-hidden transition-all">
              <div
                onClick={() => setExpandedRole(isExpanded ? null : role)}
                className="flex items-center justify-between p-6 cursor-pointer hover:bg-surface-container-high/40 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${
                    isSuper ? "bg-primary-fixed text-primary" : "bg-surface-container-highest text-secondary"
                  }`}>
                    <MaterialIcon icon={isSuper ? "admin_panel_settings" : "manage_accounts"} />
                  </div>
                  <div>
                    <h3 className="font-bold text-xl text-on-surface">{roleLabels[role] || "غير معروف"}</h3>
                    <p className="text-sm text-on-surface-variant">
                      {isSuper ? "تحكم كامل في كافة جوانب النظام" : `${permCount} صلاحية في ${modulesUsed.length} أقسام`}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                    isSuper ? "bg-primary/10 text-primary" : "bg-secondary/10 text-secondary"
                  }`}>
                    {isSuper ? "صلاحية كاملة" : `${permCount} صلاحية`}
                  </span>
                  <span className={`material-symbols-outlined text-outline-variant transition-transform ${isExpanded ? "rotate-180" : ""}`}>
                    expand_more
                  </span>
                </div>
              </div>

              {isExpanded && (
                <div className="p-8 border-t border-outline-variant/40 bg-surface-container-low/50">
                  {isSuper ? (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-primary-fixed/20">
                      <MaterialIcon icon="verified" className="text-primary" />
                      <div>
                        <p className="font-semibold text-sm text-primary">صلاحية كاملة</p>
                        <p className="text-xs text-on-surface-variant">مدير النظام لديه صلاحية كاملة على جميع العمليات.</p>
                      </div>
                    </div>
                  ) : mergedPermissions.length === 0 ? (
                    <div className="flex items-center gap-2 p-3 rounded-xl bg-surface-container-low">
                      <MaterialIcon icon="lock" className="text-outline" />
                      <div>
                        <p className="font-semibold text-sm text-on-surface-variant">لا توجد صلاحيات</p>
                        <p className="text-xs text-on-surface-variant">هذا الدور لا يمتلك صلاحيات في لوحة التحكم.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                      {Object.entries(grouped).map(([mod, modPerms]) => (
                        <div key={mod} className="space-y-4">
                          <div className="flex items-center gap-2 border-b border-outline-variant pb-2">
                            <MaterialIcon icon={mod === "products" ? "inventory_2" : mod === "orders" ? "shopping_bag" : mod === "users" ? "person_filled" : "settings"} className="text-primary text-sm" />
                            <h4 className="font-bold text-sm uppercase tracking-wider text-secondary">{moduleLabels[mod] || "غير معروف"}</h4>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            {modPerms.map((p) => {
                              const suffix = p.replace(`${mod}.`, "").replace(/_/g, " ");
                              return (
                                <label key={p} className="flex items-center gap-2 cursor-pointer group">
                                  <input type="checkbox" className="checkbox" checked />
                                  <span className="text-sm text-on-surface group-hover:text-primary transition-colors">
                                    {permissionSuffixLabels[suffix] || suffix}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="mt-8 flex justify-end gap-3">
                    <button className="btn btn-secondary">إلغاء</button>
                    <button className="btn btn-primary" onClick={() => openEdit(roleObj)}>حفظ التغييرات</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-16 p-12 border-2 border-dashed border-outline-variant/60 rounded-2xl text-center bg-surface-container-low/30">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-surface-container-high mb-4">
          <MaterialIcon icon="shield_person" className="text-outline text-3xl" />
        </div>
        <h4 className="font-headline text-2xl font-semibold mb-2">أمان بياناتك أولويتنا</h4>
        <p className="text-on-surface-variant max-w-sm mx-auto">تأكد دائماً من منح الحد الأدنى من الصلاحيات اللازمة لكل موظف لأداء مهامه الوظيفية.</p>
      </div>

      <Modal open={!!editRole} onClose={() => setEditRole(null)}
        title={`تعديل صلاحيات: ${roleLabels[editRole as string] || "غير معروف"}`}
        size="xl" submitLabel="حفظ التغييرات" onSubmit={savePermissions} loading={saving}>
        <div className="space-y-3 max-h-[60vh] overflow-y-auto">
          {allModules.map(mod => {
            const modPerms = editPerms.filter(p => p.startsWith(mod + "."));
            if (modPerms.length === 0) return null;
            const allOn = modPerms.every(p => editPerms.includes(p));
            return (
              <div key={mod} className="rounded-xl p-3 bg-surface-container-low">
                <div className="flex items-center justify-between mb-2">
                  <button onClick={() => toggleModule(mod, modPerms)}
                    className={`text-xs font-bold px-2 py-1 rounded-md transition-colors text-primary ${allOn ? "bg-primary/10" : "bg-transparent"}`}>
                    {moduleLabels[mod] || "غير معروف"}
                    <span className="mr-1 opacity-60">({modPerms.length})</span>
                  </button>
                  <label className="checkbox-label">
                    <span className="text-xs text-on-surface-variant">تحديد الكل</span>
                    <input type="checkbox" className="checkbox"
                      checked={allOn} onChange={() => toggleModule(mod, modPerms)} />
                  </label>
                </div>
                <div className="flex flex-wrap gap-2">
                  {modPerms.map(p => (
                    <label key={p} className="checkbox-label">
                      <input type="checkbox" className="checkbox"
                        checked={editPerms.includes(p)}
                        onChange={() => togglePerm(p)} />
                      <span className="text-xs">{permissionSuffixLabels[p.replace(`${mod}.`, "").replace(/_/g, " ")] || p.replace(`${mod}.`, "").replace(/_/g, " ")}</span>
                    </label>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 p-3 rounded-xl bg-surface-container-low">
          <p className="text-xs text-on-surface-variant">إجمالي الصلاحيات المحددة: {editPerms.length}</p>
        </div>
      </Modal>
    </div>
  );
}
