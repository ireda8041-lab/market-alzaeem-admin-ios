"use client";

import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setSuccess("");
    if (!phone.trim()) { setError("من فضلك أدخل رقم الجوال"); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const data = await res.json();
      if (data.success) setSuccess("تم إرسال رابط إعادة تعيين كلمة المرور. من فضلك تحقق.");
      else setError(data.message || "فشل العملية");
    } catch {
      setError("تعذر الاتصال بالخادم");
    }
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" dir="rtl" style={{ background: "var(--background)" }}>
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link href="/" className="font-headline text-3xl font-bold" style={{ color: "var(--primary)" }}>سوق الزعيم</Link>
          <p className="mt-2" style={{ color: "var(--on-surface-variant)" }}>نسيت كلمة المرور</p>
        </div>
        <form onSubmit={handleSubmit} className="rounded-2xl p-8 space-y-4" style={{ background: "var(--surface-container-lowest)", border: "1px solid var(--outline-variant)" }}>
          {error && <div className="p-3 rounded-lg text-sm" style={{ background: "var(--error-container)", color: "var(--on-error-container)" }}>{error}</div>}
          {success && <div className="p-3 rounded-lg text-sm" style={{ background: "var(--tertiary-container)", color: "var(--on-tertiary-container)" }}>{success}</div>}
          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>رقم الجوال</label>
            <input type="tel" required dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="05xxxxxxxx"
              className="input" style={{ direction: "ltr", textAlign: "left" }} />
          </div>
          <button type="submit" disabled={loading} className="btn btn-primary w-full justify-center">
            {loading ? "جاري الإرسال..." : "إرسال رابط إعادة التعيين"}
          </button>
          <p className="text-center text-sm" style={{ color: "var(--on-surface-variant)" }}>
            <Link href="/login" className="font-medium" style={{ color: "var(--primary)" }}>العودة لتسجيل الدخول</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
