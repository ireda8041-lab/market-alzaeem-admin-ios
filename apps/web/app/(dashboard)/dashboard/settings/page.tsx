"use client";
import { useState, useEffect, useCallback } from "react";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/dashboard/PageHeader";
import ImageUpload from "@/components/dashboard/ImageUpload";
import { DashboardImage } from "@/components/dashboard/DashboardImage";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
}

type Tab = "store" | "cms" | "seo" | "notifications";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "store", label: "إعدادات المتجر", icon: "store" },
  { id: "cms", label: "الصفحة الرئيسية", icon: "web" },
  { id: "seo", label: "SEO", icon: "travel_explore" },
  { id: "notifications", label: "الإشعارات", icon: "notifications" },
];

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>("store");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<Record<string, any>>({});
  const { addToast } = useToast();

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const res = await authFetch("/api/admin/settings");
      const data = await res.json();
      if (data.success) {
        setSettings(data.data || {});
      }
    } catch { /* ignore */ }
    setLoading(false);
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const field = (group: string, key: string, fallback: any = "") => {
    try { const v = settings[group]?.[key]; return v ?? fallback; } catch { return fallback; }
  };

  const updateField = (group: string, key: string, value: any) => {
    setSettings(prev => ({
      ...prev,
      [group]: { ...(prev[group] || {}), [key]: value },
    }));
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const payload = { [tab]: settings[tab] || {} };
      const res = await authFetch("/api/admin/settings", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم حفظ الإعدادات بنجاح", "success");
      } else {
        addToast(data.message || "فشل في حفظ الإعدادات", "error");
      }
    } catch {
      addToast("حدث خطأ في حفظ الإعدادات", "error");
    }
    setSaving(false);
  };

  if (loading) {
    return (
      <div className="space-y-6" dir="rtl">
        <PageHeader title="الإعدادات" subtitle="إدارة إعدادات المتجر ولوحة التحكم" />
        <div className="card p-6 space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" dir="rtl">
      <PageHeader title="الإعدادات" subtitle="إدارة إعدادات المتجر ولوحة التحكم"
        actions={<button className="btn btn-primary" onClick={saveSettings} disabled={saving}>
          {saving ? "جاري الحفظ..." : "حفظ الإعدادات"}
        </button>} />

      <div className="tabs flex-wrap">
        {TABS.map(t => (
          <button key={t.id} className={`tab ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)}>
            <MaterialIcon icon={t.icon} /> {t.label}
          </button>
        ))}
      </div>

      {tab === "store" && (
        <div className="card">
          <div className="p-6 border-b border-outline-variant/40">
            <h3 className="font-bold text-lg">معلومات المتجر</h3>
            <p className="text-sm text-on-surface-variant">البيانات الأساسية للمتجر والأسعار</p>
          </div>
          <div className="p-6 space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">اسم المتجر</label>
                <input className="input w-full" value={field("store", "name")}
                  onChange={e => updateField("store", "name", e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">العملة</label>
                <input className="input w-full" value={field("store", "currency")}
                  onChange={e => updateField("store", "currency", e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">نسبة الضريبة (%)</label>
                <input className="input w-full" type="number" min="0" max="100" step="0.1"
                  value={field("store", "tax_percentage", 0)}
                  onChange={e => updateField("store", "tax_percentage", parseFloat(e.target.value) || 0)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">رسوم التوصيل (ج.م)</label>
                <input className="input w-full" type="number" min="0" step="0.5"
                  value={field("store", "delivery_fee", 0)}
                  onChange={e => updateField("store", "delivery_fee", parseFloat(e.target.value) || 0)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">الحد الأدنى للطلب (ج.م)</label>
                <input className="input w-full" type="number" min="0"
                  value={field("store", "min_order_amount", 0)}
                  onChange={e => updateField("store", "min_order_amount", parseFloat(e.target.value) || 0)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">الحد الأدنى لطلب الجملة B2B (ج.م)</label>
                <input className="input w-full" type="number" min="0"
                  value={field("store", "b2b_min_order_amount", 500)}
                  onChange={e => updateField("store", "b2b_min_order_amount", parseFloat(e.target.value) || 0)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">البريد الإلكتروني</label>
                <input className="input w-full" type="email" value={field("store", "email")}
                  onChange={e => updateField("store", "email", e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">الهاتف</label>
                <input className="input w-full" value={field("store", "phone")}
                  onChange={e => updateField("store", "phone", e.target.value)} />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-1">العنوان</label>
                <input className="input w-full" value={field("store", "address")}
                  onChange={e => updateField("store", "address", e.target.value)} />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">وصف المتجر</label>
              <textarea className="input w-full min-h-[100px]" value={field("store", "description")}
                onChange={e => updateField("store", "description", e.target.value)} />
            </div>
          </div>
        </div>
      )}

      {tab === "cms" && (
        <>
          <div className="card">
            <div className="p-6 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">القسم الرئيسي (Hero)</h3>
              <p className="text-sm text-on-surface-variant">النصوص الرئيسية والصورة للصفحة الرئيسية</p>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">النص الرئيسي (العنوان الكبير)</label>
                <input className="input w-full" value={field("cms", "hero_title")}
                  onChange={e => updateField("cms", "hero_title", e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">النص الفرعي (الوصف)</label>
                <input className="input w-full" value={field("cms", "hero_subtitle")}
                  onChange={e => updateField("cms", "hero_subtitle", e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">صورة الهيرو الرئيسية</label>
                <ImageUpload currentImage={field("cms", "hero_banner", null)}
                  onUpload={url => updateField("cms", "hero_banner", url)} folder="cms" label="صورة الهيرو" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="p-6 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">البانرات الدعائية</h3>
              <p className="text-sm text-on-surface-variant">إدارة البانرات التي تظهر في الصفحة الرئيسية</p>
            </div>
            <div className="p-6 space-y-4">
              {(settings.cms?.hero_banners || []).map((banner: any, idx: number) => (
                <div key={idx} className="flex items-center gap-4 p-4 rounded-xl bg-surface-container-low">
                  <div className="w-24 h-16 rounded-lg bg-surface-container-high overflow-hidden flex-shrink-0">
                    {banner.image && <DashboardImage src={banner.image} className="w-full h-full object-cover" icon="image" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <input className="input w-full mb-2" placeholder="رابط البانر (اختياري)" value={banner.link || ""}
                      onChange={e => {
                        const banners = [...(settings.cms?.hero_banners || [])];
                        banners[idx] = { ...banners[idx], link: e.target.value };
                        updateField("cms", "hero_banners", banners);
                      }} />
                    <div className="flex items-center gap-2">
                      <input className="flex-1 input" placeholder="رابط الصورة" value={banner.image || ""}
                        onChange={e => {
                          const banners = [...(settings.cms?.hero_banners || [])];
                          banners[idx] = { ...banners[idx], image: e.target.value };
                          updateField("cms", "hero_banners", banners);
                        }} />
                      <button className="btn btn-secondary btn-sm">اختيار</button>
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-sm text-error"
                    onClick={() => {
                      const banners = (settings.cms?.hero_banners || []).filter((_: any, i: number) => i !== idx);
                      updateField("cms", "hero_banners", banners);
                    }}>
                    <MaterialIcon icon="delete" />
                  </button>
                </div>
              ))}
              <button className="btn btn-secondary w-full" onClick={() => {
                updateField("cms", "hero_banners", [...(settings.cms?.hero_banners || []), { image: "", link: "" }]);
              }}>
                <MaterialIcon icon="add" /> إضافة بانر جديد
              </button>
            </div>
          </div>

          <div className="card">
            <div className="p-6 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">من نحن</h3>
              <p className="text-sm text-on-surface-variant">محتوى صفحة "من نحن" والتعريف بالمتجر</p>
            </div>
            <div className="p-6">
              <label className="block text-sm font-medium mb-1">محتوى "من نحن"</label>
              <textarea className="input w-full min-h-[150px]" value={field("cms", "about_us")}
                onChange={e => updateField("cms", "about_us", e.target.value)} />
            </div>
          </div>

          <div className="card">
            <div className="p-6 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">معلومات التواصل</h3>
              <p className="text-sm text-on-surface-variant">بيانات الاتصال وروابط السوشيال ميديا</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">رقم الاتصال</label>
                  <input className="input w-full" dir="ltr" value={field("cms", "contact_phone")}
                    onChange={e => updateField("cms", "contact_phone", e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">رقم واتساب</label>
                  <input className="input w-full" dir="ltr" value={field("cms", "whatsapp")}
                    onChange={e => updateField("cms", "whatsapp", e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">رابط فيسبوك</label>
                  <input className="input w-full" dir="ltr" value={field("cms", "facebook")}
                    onChange={e => updateField("cms", "facebook", e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">رابط إنستجرام</label>
                  <input className="input w-full" dir="ltr" value={field("cms", "instagram")}
                    onChange={e => updateField("cms", "instagram", e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">رابط تيك توك</label>
                  <input className="input w-full" dir="ltr" value={field("cms", "tiktok")}
                    onChange={e => updateField("cms", "tiktok", e.target.value)} />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">رابط تويتر / X</label>
                  <input className="input w-full" dir="ltr" value={field("cms", "twitter")}
                    onChange={e => updateField("cms", "twitter", e.target.value)} />
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "seo" && (
        <div className="card">
          <div className="p-6 border-b border-outline-variant/40">
            <h3 className="font-bold text-lg">إعدادات تحسين محركات البحث (SEO)</h3>
            <p className="text-sm text-on-surface-variant">البيانات التي تظهر في نتائج البحث</p>
          </div>
          <div className="p-6 space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">عنوان الموقع (Meta Title)</label>
              <input className="input w-full" value={field("seo", "seo_title")}
                onChange={e => updateField("seo", "seo_title", e.target.value)} />
              <p className="text-xs text-on-surface-variant mt-1">يظهر في علامة تبويب المتصفح ونتائج البحث</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">وصف الموقع (Meta Description)</label>
              <textarea className="input w-full min-h-[80px]" value={field("seo", "seo_description")}
                onChange={e => updateField("seo", "seo_description", e.target.value)} />
              <p className="text-xs text-on-surface-variant mt-1">يظهر أسفل الرابط في نتائج البحث - يفضل ألا يزيد عن 160 حرف</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">الكلمات المفتاحية (SEO Keywords)</label>
              <input className="input w-full" placeholder="مثال: ماركت, تسوق أونلاين, توصيل طلبات"
                value={field("seo", "seo_keywords")}
                onChange={e => updateField("seo", "seo_keywords", e.target.value)} />
              <p className="text-xs text-on-surface-variant mt-1">افصل بين الكلمات بفاصلة</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">صورة Open Graph</label>
              <p className="text-xs text-on-surface-variant mb-2">تظهر عند مشاركة الرابط على فيسبوك وواتساب</p>
              <ImageUpload currentImage={field("seo", "seo_og_image", null)}
                onUpload={url => updateField("seo", "seo_og_image", url)} folder="seo" label="صورة OG" />
            </div>
          </div>
        </div>
      )}

      {tab === "notifications" && (
        <div className="card">
          <div className="p-6 border-b border-outline-variant/40">
            <h3 className="font-bold text-lg">إعدادات الإشعارات والتنبيهات</h3>
            <p className="text-sm text-on-surface-variant">التحكم في إشعارات وتنبيهات المتجر</p>
          </div>
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">صوت الإشعارات</p>
                <p className="text-sm text-on-surface-variant">تشغيل صوت تنبيه عند وصول طلب جديد</p>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={!!field("notifications", "sound_enabled", true)}
                  onChange={e => updateField("notifications", "sound_enabled", e.target.checked)} />
                <span className="toggle-slider" />
              </label>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">مدة رنين الإشعار (بالثواني)</label>
              <input className="input w-32" type="number" min="5" max="300"
                value={field("notifications", "ringing_duration", 30)}
                onChange={e => updateField("notifications", "ringing_duration", parseInt(e.target.value) || 30)} />
            </div>
            <div className="flex items-center justify-between pt-4 border-t border-outline-variant/40">
              <div>
                <p className="font-medium text-error">وضع الصيانة</p>
                <p className="text-sm text-on-surface-variant">تعطيل المتجر مؤقتاً للزوار وعرض صفحة صيانة</p>
              </div>
              <label className="toggle">
                <input type="checkbox" checked={!!field("notifications", "maintenance_mode", false)}
                  onChange={e => updateField("notifications", "maintenance_mode", e.target.checked)} />
                <span className="toggle-slider" />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
