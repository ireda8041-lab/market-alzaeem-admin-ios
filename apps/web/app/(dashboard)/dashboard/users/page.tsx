"use client";

function MaterialIcon({ icon, className = "", fill = false }: { icon: string; className?: string; fill?: boolean }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{ fontVariationSettings: fill ? "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24" : undefined, fontSize: "1.25rem", lineHeight: 1, verticalAlign: "middle" }}
    >
      {icon}
    </span>
  );
}

import { useState, useEffect } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import FormInput from "@/components/dashboard/form/FormInput";
import FormSelect from "@/components/dashboard/form/FormSelect";
import FormTextarea from "@/components/dashboard/form/FormTextarea";

const ROLES = [
  { value: "SUPER_ADMIN", label: "مدير النظام" },
  { value: "ADMIN", label: "مدير" },
  { value: "MANAGER", label: "مشرف" },
  { value: "BRANCH_MANAGER", label: "مدير فرع" },
  { value: "ACCOUNTANT", label: "محاسب" },
  { value: "INVENTORY_MANAGER", label: "مدير مخزون" },
  { value: "DELIVERY_MANAGER", label: "مدير توصيل" },
  { value: "DELIVERY_AGENT", label: "مندوب توصيل" },
  { value: "SALES_REP", label: "مندوب مبيعات" },
  { value: "CUSTOMER", label: "عميل" },
  { value: "B2B_CUSTOMER", label: "عميل جملة" },
];

const PAGE_SIZE = 20;

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState<number | null>(null);
  const [roleChange, setRoleChange] = useState<{userId: number; newRole: string} | null>(null);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [form, setForm] = useState({ name: "", phone: "", email: "", password: "", role: "ADMIN" as string, branchId: "" });
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editForm, setEditForm] = useState({ name: "", phone: "", email: "", role: "ADMIN" as string, branchId: "", isActive: true });
  const { addToast } = useToast();

  useEffect(() => { fetchUsers(); }, [page]);

  async function fetchUsers() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
      if (search) params.set("search", search);
      const res = await authFetch(`/api/admin/users?${params}`);
      const data = await res.json();
      if (data.success) {
        setUsers(data.data.users);
        setTotalPages(data.data.pagination?.totalPages || 1);
      }
    } catch {
      addToast("فشل تحميل المستخدمين", "error");
    }
    setLoading(false);
  }

  function handleSearch() {
    setPage(1);
    fetchUsers();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await authFetch("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: form.name, phone: form.phone, email: form.email || null,
          password: form.password, role: form.role,
          branchId: form.branchId ? parseInt(form.branchId) : null,
        }),
      });
      addToast("تم إنشاء المستخدم بنجاح", "success");
      setShowForm(false);
      setForm({ name: "", phone: "", email: "", password: "", role: "ADMIN", branchId: "" });
      fetchUsers();
    } catch {
      addToast("فشل إنشاء المستخدم", "error");
    }
  }

  async function toggleActive(userId: number, currentActive: boolean) {
    try {
      await authFetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !currentActive }),
      });
      addToast(currentActive ? "تم تعطيل المستخدم" : "تم تفعيل المستخدم", "success");
      fetchUsers();
    } catch {
      addToast("فشل تغيير حالة المستخدم", "error");
    }
  }

  async function deleteUser(userId: number) {
    try {
      await authFetch("/api/admin/users", {
        method: "DELETE",
        body: JSON.stringify({ id: userId }),
      });
      addToast("تم حذف المستخدم بنجاح", "success");
      setUsers((prev) => prev.filter((u) => u.id !== userId));
    } catch {
      addToast("فشل حذف المستخدم", "error");
    }
    setDeleteConfirm(null);
  }

  async function changeRole(userId: number, newRole: string) {
    try {
      await authFetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        body: JSON.stringify({ role: newRole }),
      });
      addToast("تم تغيير الدور بنجاح", "success");
      fetchUsers();
    } catch {
      addToast("فشل تغيير الدور", "error");
    }
    setRoleChange(null);
  }

  function startEdit(user: any) {
    setEditingUser(user);
    setEditForm({
      name: user.name || "",
      phone: user.phone || "",
      email: user.email || "",
      role: user.role || "ADMIN",
      branchId: user.branchId ? String(user.branchId) : "",
      isActive: user.isActive,
    });
  }

  async function handleEditSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editingUser) return;
    try {
      await authFetch(`/api/admin/users/${editingUser.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: editForm.name,
          phone: editForm.phone,
          email: editForm.email || null,
          role: editForm.role,
          branchId: editForm.branchId ? parseInt(editForm.branchId) : null,
          isActive: editForm.isActive,
        }),
      });
      addToast("تم تحديث المستخدم بنجاح", "success");
      setEditingUser(null);
      fetchUsers();
    } catch {
      addToast("فشل تحديث المستخدم", "error");
    }
  }

  const [roleFilter, setRoleFilter] = useState("");

  return (
    <div className="space-y-6" dir="rtl">
      {loading && users.length === 0 ? (
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="skeleton h-10 w-48" />
            <div className="skeleton h-12 w-40" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            {[1, 2, 3, 4].map(i => <div key={i} className="card p-6"><div className="skeleton h-12 w-full" /></div>)}
          </div>
          <div className="card p-6">{[1, 2, 3].map(r => <div key={r} className="skeleton h-10 w-full my-2" />)}</div>
        </div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-2">
            <div>
              <h1 className="text-5xl font-extrabold text-on-surface mb-2 tracking-tight">إدارة المستخدمين</h1>
              <p className="text-on-surface-variant text-lg">إدارة صلاحيات الموظفين والمستخدمين عبر جميع الفروع.</p>
            </div>
            <button onClick={() => setShowForm(true)} className="bg-primary text-on-primary px-8 py-3.5 rounded-lg font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-md active:scale-95">
              <MaterialIcon icon="person_add" />
              <span>إضافة مستخدم جديد</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="md:col-span-2 bg-surface-container-lowest p-1.5 rounded-xl border border-outline-variant/40 flex items-center gap-3 shadow-sm">
              <div className="bg-surface-container-high p-2 rounded-lg">
                <MaterialIcon icon="search" className="text-primary" />
              </div>
              <input type="text" placeholder="البحث عن طريق الاسم أو رقم الهاتف..." value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 outline-none" />
            </div>
            <div className="bg-surface-container-lowest p-1.5 rounded-xl border border-outline-variant/40 flex items-center gap-3 shadow-sm">
              <div className="bg-surface-container-high p-2 rounded-lg">
                <MaterialIcon icon="badge" className="text-primary" />
              </div>
              <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}
                className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 appearance-none outline-none">
                <option value="">الدور الوظيفي</option>
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>
            <div className="bg-surface-container-lowest p-1.5 rounded-xl border border-outline-variant/40 flex items-center gap-3 shadow-sm">
              <div className="bg-surface-container-high p-2 rounded-lg">
                <MaterialIcon icon="location_on" className="text-primary" />
              </div>
              <select className="flex-1 bg-transparent border-none focus:ring-0 text-sm py-2 appearance-none outline-none">
                <option value="">كل الفروع</option>
                {[...new Set(users.map(u => u.branch?.name).filter(Boolean))].map(name => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant/40 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right border-collapse">
                <thead>
                  <tr className="bg-surface-container-low/50 border-b border-outline-variant/30 text-on-surface-variant">
                    <th className="px-6 py-5 font-bold text-sm tracking-wide">الاسم</th>
                    <th className="px-6 py-5 font-bold text-sm tracking-wide">رقم الهاتف</th>
                    <th className="px-6 py-5 font-bold text-sm tracking-wide">الدور الوظيفي</th>
                    <th className="px-6 py-5 font-bold text-sm tracking-wide">الفرع</th>
                    <th className="px-6 py-5 font-bold text-sm tracking-wide">تاريخ الانضمام</th>
                    <th className="px-6 py-5 font-bold text-sm tracking-wide text-center">الحالة</th>
                    <th className="px-6 py-5 font-bold text-sm tracking-wide text-left">الإجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                      <tr key={i}>
                        {Array.from({ length: 7 }).map((__, j) => (
                          <td key={j} className="px-6 py-5"><div className="skeleton-cell h-4 w-16" /></td>
                        ))}
                      </tr>
                    ))
                  ) : users.length === 0 ? (
                    <tr><td colSpan={7}>
                      <div className="empty-state py-8">
                        <MaterialIcon icon="group_off" className="text-4xl text-on-surface-variant/40" />
                        <div className="empty-state-text">لا يوجد مستخدمين</div>
                      </div>
                    </td></tr>
                  ) : (
                    users.filter(u => !roleFilter || u.role === roleFilter).map((u) => {
                      const initials = (u.name || "?").split(" ").map((s: string) => s[0]).join("").slice(0, 2).toUpperCase();
                      const bgColors = ["bg-primary/10 text-primary", "bg-secondary/10 text-secondary", "bg-tertiary/10 text-tertiary"];
                      const bgColor = bgColors[u.id % bgColors.length];
                      return (
                        <tr key={u.id} className="hover:bg-surface-container-low/30 transition-all duration-200">
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className={`h-10 w-10 rounded-full ${bgColor} flex items-center justify-center font-bold`}>{initials}</div>
                              <div>
                                <div className="font-bold text-on-surface">{u.name}</div>
                                <div className="text-xs text-on-surface-variant">{u.email || "-"}</div>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-on-surface-variant font-medium" dir="ltr">{u.phone || "-"}</td>
                          <td className="px-6 py-5">
                            <select value={u.role} onChange={(e) => setRoleChange({ userId: u.id, newRole: e.target.value })}
                              className="bg-surface-container-low border border-outline-variant/40 rounded-lg px-2 py-1 text-sm focus:ring-1 focus:ring-primary outline-none">
                              {ROLES.map(r => (
                                <option key={r.value} value={r.value}>{r.label}</option>
                              ))}
                            </select>
                          </td>
                          <td className="px-6 py-5 text-on-surface-variant">{u.branch?.name || "-"}</td>
                          <td className="px-6 py-5 text-on-surface-variant">{new Date(u.createdAt).toLocaleDateString("ar-EG")}</td>
                          <td className="px-6 py-5 text-center">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${u.isActive ? "bg-green-100 text-green-700" : "bg-surface-container-highest text-on-surface-variant"}`}>
                              {u.isActive ? "نشط" : "غير نشط"}
                            </span>
                          </td>
                          <td className="px-6 py-5 text-left">
                            <div className="flex items-center justify-end gap-2">
                              {(u.role === "CUSTOMER" || u.role === "B2B_CUSTOMER") ? (
                                <a href={`/dashboard/customers/${u.id}`} className="p-2 hover:bg-surface-container-high rounded-lg text-primary transition-all" title="عرض">
                                  <MaterialIcon icon="visibility" />
                                </a>
                              ) : (
                                <button onClick={() => startEdit(u)} className="p-2 hover:bg-surface-container-high rounded-lg text-primary transition-all" title="تعديل">
                                  <MaterialIcon icon="edit" />
                                </button>
                              )}
                              {u.role !== "SUPER_ADMIN" && (
                                <button onClick={() => setDeleteConfirm(u.id)} className="p-2 hover:bg-error-container/40 rounded-lg text-error transition-all" title="حذف">
                                  <MaterialIcon icon="delete" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
            <div className="bg-surface-container-low/30 px-6 py-4 flex items-center justify-between border-t border-outline-variant/30">
              <div className="text-sm text-on-surface-variant">إظهار 1 إلى {Math.min(users.length, 20)} من أصل {totalPages * 20 || users.length} مستخدم</div>
              <div className="flex items-center gap-2">
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1} className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline-variant hover:bg-surface-container-high transition-colors disabled:opacity-50">
                  <MaterialIcon icon="chevron_right" className="text-sm" />
                </button>
                {Array.from({ length: Math.min(totalPages, 3) }).map((_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold ${page === i + 1 ? "bg-primary text-on-primary" : "border border-outline-variant hover:bg-surface-container-high transition-colors"}`}>
                    {i + 1}
                  </button>
                ))}
                <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="w-8 h-8 rounded-lg flex items-center justify-center border border-outline-variant hover:bg-surface-container-high transition-colors disabled:opacity-50">
                  <MaterialIcon icon="chevron_left" className="text-sm" />
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">إضافة مستخدم</h3>
              <button onClick={() => setShowForm(false)} className="btn btn-ghost btn-sm"><MaterialIcon icon="close" /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body space-y-4">
                <div className="form-grid-2">
                  <div className="form-group">
                    <FormInput
                      label="الاسم *"
                      value={form.name}
                      onChange={(value) => setForm({ ...form, name: value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <FormInput
                      label="الهاتف *"
                      value={form.phone}
                      onChange={(value) => setForm({ ...form, phone: value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <FormInput
                      label="البريد الإلكتروني"
                      value={form.email}
                      onChange={(value) => setForm({ ...form, email: value })}
                      type="email"
                    />
                  </div>
                  <div className="form-group">
                    <FormInput
                      label="كلمة المرور *"
                      value={form.password}
                      onChange={(value) => setForm({ ...form, password: value })}
                      type="password"
                      required
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <FormSelect
                      label="الدور *"
                      value={form.role}
                      onChange={(value) => setForm({ ...form, role: value })}
                      options={ROLES.map(r => ({ value: r.value, label: r.label }))}
                    />
                  </div>
                  <div className="form-group">
                    <FormInput
                      label="الفرع"
                      value={form.branchId}
                      onChange={(value) => setForm({ ...form, branchId: value })}
                      type="number"
                      placeholder="رقم الفرع"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-secondary">إلغاء</button>
                <button type="submit" className="btn btn-primary">إنشاء</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={deleteConfirm !== null}
        title="حذف المستخدم"
        message="هل أنت متأكد من حذف هذا المستخدم؟"
        danger
        onConfirm={() => { if (deleteConfirm !== null) deleteUser(deleteConfirm); }}
        onCancel={() => setDeleteConfirm(null)}
      />

      <ConfirmModal
        open={roleChange !== null}
        title="تغيير الدور"
        message={`هل أنت متأكد من تغيير الدور إلى ${roleChange ? ROLES.find(r => r.value === roleChange.newRole)?.label || "غير معروف" : ""}؟`}
        onConfirm={() => { if (roleChange) { changeRole(roleChange.userId, roleChange.newRole); } }}
        onCancel={() => setRoleChange(null)}
      />

      {editingUser && (
        <div className="modal-overlay" onClick={() => setEditingUser(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">تعديل المستخدم - {editingUser.name}</h3>
              <button onClick={() => setEditingUser(null)} className="btn btn-ghost btn-sm"><MaterialIcon icon="close" /></button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body space-y-4">
                <div className="form-grid-2">
                  <div className="form-group">
                    <FormInput
                      label="الاسم *"
                      value={editForm.name}
                      onChange={(value) => setEditForm({ ...editForm, name: value })}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <FormInput
                      label="الهاتف *"
                      value={editForm.phone}
                      onChange={(value) => setEditForm({ ...editForm, phone: value })}
                      required
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <FormInput
                      label="البريد الإلكتروني"
                      value={editForm.email}
                      onChange={(value) => setEditForm({ ...editForm, email: value })}
                      type="email"
                    />
                  </div>
                  <div className="form-group">
                    <FormSelect
                      label="الدور *"
                      value={editForm.role}
                      onChange={(value) => setEditForm({ ...editForm, role: value })}
                      options={ROLES.map(r => ({ value: r.value, label: r.label }))}
                    />
                  </div>
                </div>
                <div className="form-grid-2">
                  <div className="form-group">
                    <FormInput
                      label="الفرع"
                      value={editForm.branchId}
                      onChange={(value) => setEditForm({ ...editForm, branchId: value })}
                      type="number"
                      placeholder="رقم الفرع"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">الحالة</label>
                    <div className="flex items-center gap-3 mt-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="isActive"
                          checked={editForm.isActive === true}
                          onChange={() => setEditForm({ ...editForm, isActive: true })}
                          className="radio"
                        />
                        <span className="text-sm">نشط</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="isActive"
                          checked={editForm.isActive === false}
                          onChange={() => setEditForm({ ...editForm, isActive: false })}
                          className="radio"
                        />
                        <span className="text-sm">معطل</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setEditingUser(null)} className="btn btn-secondary">إلغاء</button>
                <button type="submit" className="btn btn-primary">حفظ التعديلات</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
