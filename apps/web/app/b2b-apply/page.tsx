"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authFetch, getAccessToken } from "@/lib/auth-client";
import { analytics } from "@/lib/analytics";

export default function B2BApplyPage() {
  const router = useRouter();
  const [form, setForm] = useState({ companyName: "", commercialRegister: "", taxNumber: "", businessType: "" });
  const [loading, setLoading] = useState(false);
  const [existingProfile, setExistingProfile] = useState<any>(null);
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    const token = getAccessToken();
    if (!token) { router.push("/login?redirect=/b2b-apply"); return; }
    authFetch("/api/b2b").then(r => r.json()).then(d => {
      if (d.success) {
        setExistingProfile(d.data.profile);
        setStatus(d.data.isApprovedB2B ? "APPROVED" : d.data.profile ? "PENDING" : "");
        if (d.data.profile) {
          setForm({
            companyName: d.data.profile.companyName || "",
            commercialRegister: d.data.profile.commercialRegister || "",
            taxNumber: d.data.profile.taxNumber || "",
            businessType: d.data.profile.businessType || "",
          });
        }
      }
    }).catch(() => {});
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const res = await authFetch("/api/b2b", { method: "POST", body: JSON.stringify(form) });
    const data = await res.json();
    if (data.success) {
      analytics.b2bApply();
      setExistingProfile(data.data.profile);
      setStatus("PENDING");
      alert("تم تقديم الطلب بنجاح! فريقنا سيراجعه ويعتمده.");
    } else {
      alert(data.message || "فشل تقديم الطلب");
    }
    setLoading(false);
  }

  if (status === "APPROVED") return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4" dir="rtl">
      <div className="max-w-md w-full text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="material-symbols-outlined text-emerald-600" style={{ fontSize: "2.5rem", fontVariationSettings: "'FILL' 1" }}>check_circle</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">حساب الجملة معتمد!</h1>
        <p className="text-gray-500 mb-6">تقدر تشوف أسعار الجملة وتعمل طلبات جملة دلوقتي</p>
        <Link href="/products" className="block py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700">تصفح المنتجات</Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <header className="bg-white border-b border-gray-100 shadow-sm sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-emerald-700">سوق الزعيم</Link>
          <Link href="/products" className="text-sm text-gray-600 hover:text-emerald-600">المنتجات</Link>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="material-symbols-outlined text-purple-600" style={{ fontSize: "2rem" }}>business</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">تسجيل حساب جملة B2B</h1>
          <p className="text-gray-500 mt-2">أسعار جملة خاصة، طلبات بالكمية، وتسهيلات ائتمانية</p>
        </div>

        {status === "PENDING" && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 flex items-center gap-3">
            <span className="material-symbols-outlined text-amber-600" style={{ fontSize: "1.5rem", fontVariationSettings: "'FILL' 1" }}>hourglass_empty</span>
            <div>
              <p className="font-semibold text-amber-800">طلبك بانتظار المراجعة</p>
              <p className="text-sm text-amber-600">فريقنا يراجع طلبك ويعتمده في أسرع وقت</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">اسم الشركة / المحل *</label>
            <input required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100" placeholder="اسم الشركة" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">السجل التجاري</label>
            <input value={form.commercialRegister} onChange={(e) => setForm({ ...form, commercialRegister: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100" placeholder="رقم السجل التجاري (اختياري)" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">الرقم الضريبي</label>
            <input value={form.taxNumber} onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100" placeholder="الرقم الضريبي (اختياري)" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">نوع النشاط *</label>
            <select required value={form.businessType} onChange={(e) => setForm({ ...form, businessType: e.target.value })}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100">
              <option value="">اختار نوع النشاط</option>
              <option value="restaurant">مطعم / كافيه</option>
              <option value="supermarket">سوبر ماركت / بقالة</option>
              <option value="wholesale">تاجر جملة</option>
              <option value="distributor">موزع</option>
              <option value="factory">مصنع</option>
              <option value="hotel">فندق</option>
              <option value="other">أخرى</option>
            </select>
          </div>

          <div className="pt-4 flex gap-3">
            <button type="submit" disabled={loading} className="flex-1 py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 disabled:opacity-50 transition-colors">
              {loading ? "جاري التقديم..." : status === "PENDING" ? "تحديث البيانات" : "تقديم الطلب"}
            </button>
            <Link href="/products" className="flex-1 py-3 bg-white border border-gray-200 rounded-xl font-medium text-gray-600 text-center hover:border-emerald-300">
              استمرار كعميل عادي
            </Link>
          </div>
        </form>

        <div className="mt-8 bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4">مميزات حساب الجملة</h3>
          <div className="space-y-3">
            {[
              { icon: "local_offer", text: "أسعار جملة خاصة على كل المنتجات" },
              { icon: "credit_score", text: "تسهيلات ائتمانية وحد ائتماني" },
              { icon: "shopping_cart", text: "طلبات بالكمية مع حد أدنى" },
              { icon: "person", text: "مندوب مخصص لمتابعة طلباتك" },
              { icon: "receipt_long", text: "فاتورة رسمية لكل طلب" },
            ].map(({ icon, text }) => (
              <div key={icon} className="flex items-center gap-3">
                <span className="material-symbols-outlined text-emerald-600" style={{ fontSize: "1.2rem", fontVariationSettings: "'FILL' 0" }}>{icon}</span>
                <p className="text-sm text-gray-600">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}