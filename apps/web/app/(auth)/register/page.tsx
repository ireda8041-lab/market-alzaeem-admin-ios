"use client";

import { useState } from "react";
import Link from "next/link";
import { authFetch, isAdminRole, setSession } from "@/lib/auth-client";
import { analytics } from "@/lib/analytics";

type CustomerType = "B2C" | "B2B";

export default function RegisterPage() {
  const [customerType, setCustomerType] = useState<CustomerType>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("type") === "b2b") return "B2B";
    }
    return "B2C";
  });
  const [form, setForm] = useState({
    name: "",
    phone: "",
    email: "",
    password: "",
    confirmPassword: "",
    companyName: "",
    commercialRegister: "",
    taxNumber: "",
    businessType: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (form.password !== form.confirmPassword) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }

    if (customerType === "B2B" && !form.companyName.trim()) {
      setError("اسم الشركة مطلوب لحساب الجملة");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          name: form.name,
          phone: form.phone,
          email: form.email || null,
          password: form.password,
          customerType,
        }),
      });

      const data = await res.json();

      if (!data.success) {
        setError(data.message || "فشل التسجيل");
        setLoading(false);
        return;
      }

      setSession(data.data.accessToken, data.data.user);
      analytics.signUp("email");

      if (customerType === "B2B") {
        const b2bRes = await authFetch("/api/b2b", {
          method: "POST",
          body: JSON.stringify({
            companyName: form.companyName,
            commercialRegister: form.commercialRegister || null,
            taxNumber: form.taxNumber || null,
            businessType: form.businessType || null,
          }),
        });
        const b2bData = await b2bRes.json();
        if (!b2bData.success) {
          setError(b2bData.message || "تم إنشاء الحساب لكن فشل تقديم طلب الجملة");
          setLoading(false);
          return;
        }
      }

      if (isAdminRole(data.data.user.role)) {
        window.location.href = "/dashboard";
      } else {
        window.location.href = customerType === "B2B" ? "/login?registered=b2b" : "/";
      }
    } catch {
      setError("تعذر الاتصال بالخادم");
    }

    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12" dir="rtl" style={{ background: "var(--background)" }}>
      <div className="max-w-lg w-full">
        <div className="text-center mb-8">
          <Link href="/" className="font-headline text-3xl font-bold" style={{ color: "var(--primary)" }}>
            سوق الزعيم
          </Link>
          <p className="mt-2" style={{ color: "var(--on-surface-variant)" }}>إنشاء حساب جديد</p>
        </div>

        <div className="flex gap-2 mb-4 p-1 rounded-xl" style={{ background: "var(--surface-container-lowest)", border: "1px solid var(--outline-variant)" }}>
          <button
            type="button"
            onClick={() => setCustomerType("B2C")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              customerType === "B2C" ? "text-white" : ""
            }`}
            style={customerType === "B2C" ? { background: "var(--primary)" } : { color: "var(--on-surface-variant)" }}
          >
            عميل تجزئة
          </button>
          <button
            type="button"
            onClick={() => setCustomerType("B2B")}
            className={`flex-1 py-2.5 rounded-lg text-sm font-medium transition-colors ${
              customerType === "B2B" ? "text-white" : ""
            }`}
            style={customerType === "B2B" ? { background: "var(--primary)" } : { color: "var(--on-surface-variant)" }}
          >
            عميل جملة
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl p-8 space-y-4" style={{ background: "var(--surface-container-lowest)", border: "1px solid var(--outline-variant)" }}
        >
          {error && (
            <div className="p-3 rounded-lg text-sm" style={{ background: "var(--error-container)", color: "var(--on-error-container)" }}>{error}</div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>الاسم الكامل</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>رقم الجوال</label>
            <input
              type="tel"
              required
              dir="ltr"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="05xxxxxxxx"
              className="input"
              style={{ direction: "ltr", textAlign: "left" }}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>البريد الإلكتروني (اختياري)</label>
            <input
              type="email"
              dir="ltr"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="input"
            />
          </div>

          {customerType === "B2B" && (
            <>
              <div className="pt-2" style={{ borderTop: "1px solid var(--outline-variant)" }}>
                <p className="text-sm font-semibold mb-3" style={{ color: "var(--primary)" }}>بيانات الشركة</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>اسم الشركة</label>
                <input
                  type="text"
                  required
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="input"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>السجل التجاري</label>
                  <input
                    type="text"
                    value={form.commercialRegister}
                    onChange={(e) => setForm({ ...form, commercialRegister: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>الرقم الضريبي</label>
                  <input
                    type="text"
                    value={form.taxNumber}
                    onChange={(e) => setForm({ ...form, taxNumber: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>نوع النشاط</label>
                <input
                  type="text"
                  placeholder="مطعم، بقالة، شركة..."
                  value={form.businessType}
                  onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                  className="input"
                />
              </div>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                الإدارة هتراجع طلب الجملة قبل تفعيل الأسعار الخاصة.
              </p>
            </>
          )}

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>كلمة المرور</label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="input"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>تأكيد كلمة المرور</label>
            <input
              type="password"
              required
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className="input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full justify-center"
          >
            {loading ? "جاري التسجيل..." : "إنشاء الحساب"}
          </button>

          <p className="text-center text-sm" style={{ color: "var(--on-surface-variant)" }}>
            لديك حساب؟{" "}
            <Link href="/login" className="font-medium" style={{ color: "var(--primary)" }}>
              تسجيل الدخول
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
