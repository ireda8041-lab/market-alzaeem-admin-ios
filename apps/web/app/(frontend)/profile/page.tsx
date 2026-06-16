"use client";
import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { authFetch, getStoredUser, logoutSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";

const MaterialIcon = ({ icon, className = "", style }: { icon: string; className?: string; style?: React.CSSProperties }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1, ...style }}>{icon}</span>
);

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "مدير النظام", ADMIN: "مسؤول", MANAGER: "مدير",
  BRANCH_MANAGER: "مدير فرع", ACCOUNTANT: "محاسب", INVENTORY_MANAGER: "مدير مخزون",
  DELIVERY_MANAGER: "مدير توصيل", DELIVERY_AGENT: "مندوب", SALES_REP: "مندوب مبيعات",
  USER: "عميل",
};

const CUSTOMER_TYPE_LABELS: Record<string, string> = {
  B2C: "عميل عادي", B2B: "عميل جملة",
};

export default function ProfilePage() {
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "" });
  const [userName, setUserName] = useState("");
  const [addresses, setAddresses] = useState<any[]>([]);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<any | null>(null);
  const [addressForm, setAddressForm] = useState({ title: "", fullAddress: "", city: "", area: "", isDefault: false });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const u = getStoredUser<{ name?: string }>();
    if (u?.name) setUserName(u.name);
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return;
    const h = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) setDropdownOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, [dropdownOpen]);

  const fetchProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch("/api/profile");
      const j = await res.json();
      if (j.success) {
        setProfile(j.data.profile);
        setForm({
          name: j.data.profile.name || "",
          phone: j.data.profile.phone || "",
          email: j.data.profile.email || "",
        });
      }
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { fetchProfile(); }, [fetchProfile]);

  const fetchAddresses = useCallback(async () => {
    try {
      const res = await authFetch("/api/addresses");
      const j = await res.json();
      if (j.success) setAddresses(j.data.addresses || []);
    } catch {}
  }, []);

  useEffect(() => { fetchAddresses(); }, [fetchAddresses]);

  const saveAddress = async () => {
    if (!addressForm.fullAddress.trim()) return;
    try {
      const res = await authFetch(editingAddress ? `/api/addresses/${editingAddress.id}` : "/api/addresses", {
        method: editingAddress ? "PATCH" : "POST",
        body: JSON.stringify(addressForm),
      });
      const j = await res.json();
      if (j.success) {
        fetchAddresses();
        setShowAddressForm(false);
        setEditingAddress(null);
        setAddressForm({ title: "", fullAddress: "", city: "", area: "", isDefault: false });
      }
    } catch {}
  };

  const deleteAddress = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا العنوان؟")) return;
    try {
      const res = await authFetch(`/api/addresses/${id}`, { method: "DELETE" });
      const j = await res.json();
      if (j.success) fetchAddresses();
    } catch {}
  };

  const openAddressForm = (addr?: any) => {
    if (addr) {
      setEditingAddress(addr);
      setAddressForm({ title: addr.title || "", fullAddress: addr.fullAddress, city: addr.city || "", area: addr.area || "", isDefault: addr.isDefault });
    } else {
      setEditingAddress(null);
      setAddressForm({ title: "", fullAddress: "", city: "", area: "", isDefault: false });
    }
    setShowAddressForm(true);
  };

  const saveProfile = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const res = await authFetch("/api/profile", {
        method: "PATCH",
        body: JSON.stringify(form),
      });
      const j = await res.json();
      if (j.success) {
        setMessage({ type: "success", text: "تم حفظ التغييرات بنجاح" });
        setProfile((prev: any) => prev ? { ...prev, ...j.data.profile } : prev);
        setEditing(false);
        setUserName(form.name || userName);
      } else {
        setMessage({ type: "error", text: j.message || "حدث خطأ أثناء الحفظ" });
      }
    } catch {
      setMessage({ type: "error", text: "حدث خطأ في الاتصال" });
    }
    setSaving(false);
  };

  const initials = userName.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) || "م";

  function renderHeader() {
    return (
      <header className="sticky top-0 z-50 bg-surface/95 backdrop-blur-md border-b border-outline-variant/60 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-extrabold" style={{ color: "var(--primary)" }}>سوق الزعيم</Link>
          <div className="flex items-center gap-3">
            <Link href="/products" className="text-sm font-medium hidden sm:inline" style={{ color: "var(--on-surface-variant)" }}>المنتجات</Link>
            <Link href="/track-order" className="text-sm font-medium hidden sm:inline" style={{ color: "var(--on-surface-variant)" }}>تتبع الطلب</Link>
            <div className="relative" ref={dropRef}>
              <button onClick={() => setDropdownOpen(!dropdownOpen)} className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: "var(--surface-container-highest)", color: "var(--primary)" }}>
                {initials}
              </button>
              {dropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setDropdownOpen(false)} />
                  <div className="absolute left-0 top-full mt-2 w-52 bg-surface-container-lowest border border-outline-variant rounded-xl shadow-xl z-50 overflow-hidden animate-scale-in">
                    <div className="p-3 border-b border-outline-variant/40">
                      <p className="text-sm font-bold">{userName || "عميل"}</p>
                    </div>
                    <Link href="/wallet" onClick={() => setDropdownOpen(false)} className="flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface-container transition-colors" style={{ color: "var(--on-surface)" }}>
                      <MaterialIcon icon="account_balance_wallet" /> المحفظة
                    </Link>
                    <button onClick={() => { logoutSession(); }} className="w-full flex items-center gap-2 px-4 py-2.5 text-sm hover:bg-surface-container transition-colors" style={{ color: "var(--on-surface)" }}>
                      <MaterialIcon icon="logout" /> تسجيل الخروج
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </header>
    );
  }

  function renderMessage() {
    if (!message) return null;
    return (
      <div className={`p-3 rounded-xl text-sm font-medium flex items-center gap-2 ${message.type === "success" ? "bg-success/10 text-success" : "bg-error/10 text-error"}`}>
        <MaterialIcon icon={message.type === "success" ? "check_circle" : "error"} />
        {message.text}
      </div>
    );
  }

  function renderProfileInfo() {
    if (!profile) return null;
    const p = profile;
    const roleLabel = ROLE_LABELS[p.role] || p.role;
    const custLabel = CUSTOMER_TYPE_LABELS[p.customerType] || "عميل";
    const b2p = p.b2bProfile;
    const regDate = p.createdAt ? new Date(p.createdAt).toLocaleDateString("ar-EG", { day: "numeric", month: "short", year: "numeric" }) : "-";

    return (
      <div className="card rounded-2xl p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-bold shrink-0" style={{ background: "color-mix(in srgb, var(--primary) 12%, transparent)", color: "var(--primary)" }}>
            {initials}
          </div>
          <div className="flex-1 space-y-4 w-full">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-2xl font-bold font-headline" style={{ color: "var(--on-surface)" }}>{p.name || "بدون اسم"}</h2>
                <p className="text-sm" style={{ color: "var(--on-surface-variant)" }}>{roleLabel} · {custLabel}</p>
              </div>
              <button onClick={() => setEditing(true)} className="btn btn-ghost btn-sm gap-1">
                <MaterialIcon icon="edit" /> تعديل
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-outline-variant/40">
              <div>
                <p className="text-xs font-medium" style={{ color: "var(--on-surface-variant)" }}>رقم الهاتف</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: "var(--on-surface)" }}>{p.phone || "-"}</p>
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: "var(--on-surface-variant)" }}>البريد الإلكتروني</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: "var(--on-surface)" }}>{p.email || "-"}</p>
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: "var(--on-surface-variant)" }}>تاريخ التسجيل</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: "var(--on-surface)" }}>{regDate}</p>
              </div>
              <div>
                <p className="text-xs font-medium" style={{ color: "var(--on-surface-variant)" }}>نوع الحساب</p>
                <p className="text-sm font-medium mt-0.5" style={{ color: "var(--on-surface)" }}>{custLabel}</p>
              </div>
            </div>

            {b2p && (
              <div className="p-4 rounded-xl" style={{ background: "var(--surface-container-low)" }}>
                <p className="text-xs font-medium mb-2" style={{ color: "var(--on-surface-variant)" }}>معلومات الجملة</p>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>الشركة: </span><span className="font-medium">{b2p.companyName || "-"}</span></div>
                  <div><span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>النشاط: </span><span className="font-medium">{b2p.businessType || "-"}</span></div>
                  <div><span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>الحد الائتماني: </span><span className="font-medium">{(b2p.creditLimit || 0).toLocaleString("ar-EG")} ج.م</span></div>
                  <div><span className="text-xs" style={{ color: "var(--on-surface-variant)" }}>الخصم: </span><span className="font-medium">{b2p.customDiscount || 0}%</span></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  function renderStats() {
    if (!profile) return null;
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="stat-card rounded-xl p-4">
          <p className="stat-value">{profile._count?.orders || 0}</p>
          <p className="stat-label">إجمالي الطلبات</p>
        </div>
        <div className="stat-card rounded-xl p-4">
          <p className="stat-value">{profile._count?.addresses || 0}</p>
          <p className="stat-label">العناوين</p>
        </div>
        <div className="stat-card rounded-xl p-4">
          <p className="stat-value">{profile.isApprovedB2B ? "نعم" : "لا"}</p>
          <p className="stat-label">جملة معتمد</p>
        </div>
        <div className="stat-card rounded-xl p-4">
          <p className="stat-value">{ROLE_LABELS[profile.role] || profile.role}</p>
          <p className="stat-label">الدور</p>
        </div>
      </div>
    );
  }

  function renderQuickLinks() {
    return (
      <div className="card rounded-2xl p-5">
        <h3 className="font-bold text-lg mb-4" style={{ color: "var(--on-surface)" }}>روابط سريعة</h3>
        <div className="space-y-2">
          <Link href="/orders" className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container transition-colors text-sm font-medium" style={{ color: "var(--on-surface)" }}>
            <MaterialIcon icon="receipt_long" style={{ color: "var(--primary)" }} /> طلباتي
          </Link>
          <Link href="/wallet" className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container transition-colors text-sm font-medium" style={{ color: "var(--on-surface)" }}>
            <MaterialIcon icon="account_balance_wallet" style={{ color: "var(--primary)" }} /> المحفظة
          </Link>
          <Link href="/wishlist" className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container transition-colors text-sm font-medium" style={{ color: "var(--on-surface)" }}>
            <MaterialIcon icon="favorite" style={{ color: "var(--error)" }} /> المفضلة
          </Link>
          <Link href="/track-order" className="flex items-center gap-3 p-3 rounded-xl hover:bg-surface-container transition-colors text-sm font-medium" style={{ color: "var(--on-surface)" }}>
            <MaterialIcon icon="location_on" style={{ color: "var(--primary)" }} /> تتبع الطلب
          </Link>
        </div>
      </div>
    );
  }

  function renderEditModal() {
    if (!editing) return null;
    return (
      <>
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={() => setEditing(false)} />
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setEditing(false)}>
          <div className="modal-content w-full max-w-md rounded-2xl p-6" style={{ background: "var(--surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h3 className="modal-title">تعديل الملف الشخصي</h3>
              <button onClick={() => setEditing(false)} className="btn btn-ghost btn-sm p-1"><MaterialIcon icon="close" /></button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: "var(--on-surface-variant)" }}>الاسم</label>
                <input className="input w-full" value={form.name} onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))} placeholder="الاسم بالكامل" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: "var(--on-surface-variant)" }}>رقم الهاتف</label>
                <input className="input w-full" value={form.phone} onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))} placeholder="01XXXXXXXXX" dir="ltr" />
              </div>
              <div>
                <label className="text-xs font-medium mb-1.5 block" style={{ color: "var(--on-surface-variant)" }}>البريد الإلكتروني</label>
                <input className="input w-full" value={form.email} onChange={(e) => setForm(f => ({ ...f, email: e.target.value }))} placeholder="email@example.com" dir="ltr" type="email" />
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-outline-variant/40">
              <button onClick={() => setEditing(false)} className="btn btn-ghost">إلغاء</button>
              <button onClick={saveProfile} disabled={saving} className="btn btn-primary gap-2">
                {saving ? <MaterialIcon icon="progress_activity" /> : <MaterialIcon icon="save" />}
                {saving ? "جاري الحفظ..." : "حفظ التغييرات"}
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  function renderSkeleton() {
    return (
      <div className="space-y-6">
        <div className="card rounded-2xl p-8"><div className="skeleton h-40 w-full" /></div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <div key={i} className="card rounded-xl p-4"><div className="skeleton h-16 w-full" /></div>)}
        </div>
      </div>
    );
  }

  function renderMainContent() {
    if (loading) return renderSkeleton();
    return (
      <>
        {renderMessage()}
        {renderProfileInfo()}
        {renderStats()}
        <div className="card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-lg" style={{ color: "var(--on-surface)" }}>العناوين</h3>
            <button onClick={() => openAddressForm()} className="btn btn-ghost btn-sm gap-1">
              <MaterialIcon icon="add" /> إضافة عنوان
            </button>
          </div>
          {addresses.length === 0 ? (
            <p className="text-sm py-4 text-center" style={{ color: "var(--on-surface-variant)" }}>لا توجد عناوين مسجلة</p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr: any) => (
                <div key={addr.id} className="flex items-start justify-between p-3 rounded-xl" style={{ background: "var(--surface-container-low)" }}>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm">{addr.title || "عنوان"}</span>
                      {addr.isDefault && <span className="text-[10px] px-2 py-0.5 rounded-full font-medium" style={{ background: "color-mix(in srgb, var(--primary) 12%, transparent)", color: "var(--primary)" }}>افتراضي</span>}
                    </div>
                    <p className="text-xs mt-1" style={{ color: "var(--on-surface-variant)" }}>{addr.fullAddress}</p>
                    {(addr.city || addr.area) && <p className="text-xs" style={{ color: "var(--on-surface-variant)" }}>{[addr.city, addr.area].filter(Boolean).join(" - ")}</p>}
                  </div>
                  <div className="flex gap-1 mr-2 shrink-0">
                    <button onClick={() => openAddressForm(addr)} className="p-1.5 rounded-lg hover:bg-surface-container-higher transition-colors"><MaterialIcon icon="edit" /></button>
                    <button onClick={() => deleteAddress(addr.id)} className="p-1.5 rounded-lg hover:bg-error/10 transition-colors" style={{ color: "var(--error)" }}><MaterialIcon icon="delete" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {showAddressForm && (
          <>
            <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" onClick={() => setShowAddressForm(false)} />
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setShowAddressForm(false)}>
              <div className="modal-content w-full max-w-md rounded-2xl p-6" style={{ background: "var(--surface-container-lowest)" }} onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-5">
                  <h3 className="modal-title">{editingAddress ? "تعديل العنوان" : "إضافة عنوان"}</h3>
                  <button onClick={() => setShowAddressForm(false)} className="btn btn-ghost btn-sm p-1"><MaterialIcon icon="close" /></button>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-medium mb-1.5 block" style={{ color: "var(--on-surface-variant)" }}>اسم العنوان</label>
                    <input className="input w-full" value={addressForm.title} onChange={(e) => setAddressForm(f => ({ ...f, title: e.target.value }))} placeholder="مثلاً: المنزل، العمل" />
                  </div>
                  <div>
                    <label className="text-xs font-medium mb-1.5 block" style={{ color: "var(--on-surface-variant)" }}>العنوان كاملاً *</label>
                    <textarea className="input w-full min-h-[80px]" value={addressForm.fullAddress} onChange={(e) => setAddressForm(f => ({ ...f, fullAddress: e.target.value }))} placeholder="الشارع، المنطقة، المدينة" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium mb-1.5 block" style={{ color: "var(--on-surface-variant)" }}>المدينة</label>
                      <input className="input w-full" value={addressForm.city} onChange={(e) => setAddressForm(f => ({ ...f, city: e.target.value }))} placeholder="المدينة" />
                    </div>
                    <div>
                      <label className="text-xs font-medium mb-1.5 block" style={{ color: "var(--on-surface-variant)" }}>المنطقة</label>
                      <input className="input w-full" value={addressForm.area} onChange={(e) => setAddressForm(f => ({ ...f, area: e.target.value }))} placeholder="المنطقة" />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={addressForm.isDefault} onChange={(e) => setAddressForm(f => ({ ...f, isDefault: e.target.checked }))} className="w-4 h-4 rounded border-gray-300" />
                    <span className="text-sm">تعيين كعنوان افتراضي</span>
                  </label>
                </div>
                <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-outline-variant/40">
                  <button onClick={() => setShowAddressForm(false)} className="btn btn-ghost">إلغاء</button>
                  <button onClick={saveAddress} className="btn btn-primary">{editingAddress ? "حفظ التغييرات" : "إضافة العنوان"}</button>
                </div>
              </div>
            </div>
          </>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="card rounded-2xl p-5">
              <h3 className="font-bold text-lg mb-4" style={{ color: "var(--on-surface)" }}>معلومات الحساب</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b border-outline-variant/40">
                  <span style={{ color: "var(--on-surface-variant)" }}>معرف المستخدم</span>
                  <span className="font-mono font-medium" style={{ color: "var(--on-surface)" }}>{profile?.id?.slice(0, 8) || "-"}...</span>
                </div>
                <div className="flex justify-between py-2 border-b border-outline-variant/40">
                  <span style={{ color: "var(--on-surface-variant)" }}>نوع العميل</span>
                  <span className="font-medium">{CUSTOMER_TYPE_LABELS[profile?.customerType] || profile?.customerType || "-"}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span style={{ color: "var(--on-surface-variant)" }}>معتمد للجملة</span>
                  <span className={`font-medium ${profile?.isApprovedB2B ? "text-success" : "text-error"}`}>{profile?.isApprovedB2B ? "نعم" : "لا"}</span>
                </div>
              </div>
            </div>
          </div>
          <div className="space-y-6">
            {renderQuickLinks()}
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen" style={{ background: "var(--background)" }} dir="rtl">
      {renderHeader()}
      <main className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold font-headline" style={{ color: "var(--on-surface)" }}>الملف الشخصي</h1>
            <p className="text-sm mt-1" style={{ color: "var(--on-surface-variant)" }}>عرض وتعديل بيانات حسابك</p>
          </div>
        </div>
        {renderMainContent()}
      </main>
      {renderEditModal()}
    </div>
  );
}
