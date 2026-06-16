"use client";

import { useState } from "react";
import Link from "next/link";

export default function ResetPasswordPage() {
  const [token, setToken] = useState(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      return params.get("token") || "";
    }
    return "";
  });
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(""); setSuccess("");

    if (!token) { setError("رابط غير صالح"); return; }
    if (password.length < 6) { setError("كلمة المرور لازم تكون 6 أحرف على الأقل"); return; }
    if (password !== confirm) { setError("كلمتا المرور غير متطابقتين"); return; }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json();
      if (data.success) setSuccess("تم تغيير كلمة المرور بنجاح! تقدر دلوقتي تسجل دخول.");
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
          <p className="mt-2" style={{ color: "var(--on-surface-variant)" }}>تعيين كلمة مرور جديدة</p>
        </div>
        <form onSubmit={handleSubmit} className="rounded-2xl p-8 space-y-4" style={{ background: "var(--surface-container-lowest)", border: "1px solid var(--outline-variant)" }}>
          {error && <div className="p-3 rounded-lg text-sm" style={{ background: "var(--error-container)", color: "var(--on-error-container)" }}>{error}</div>}
          {success ? (
            <div className="text-center">
              <div className="p-3 rounded-lg text-sm mb-4" style={{ background: "var(--tertiary-container)", color: "var(--on-tertiary-container)" }}>{success}</div>
              <Link href="/login" className="font-medium hover:underline" style={{ color: "var(--primary)" }}>تسجيل الدخول</Link>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>كلمة المرور الجديدة</label>
                <input type="password" required minLength={6} value={password} onChange={(e) => setPassword(e.target.value)}
                  className="input" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>تأكيد كلمة المرور</label>
                <input type="password" required minLength={6} value={confirm} onChange={(e) => setConfirm(e.target.value)}
                  className="input" />
              </div>
              <button type="submit" disabled={loading} className="btn btn-primary w-full justify-center">
                {loading ? "جاري التحديث..." : "تعيين كلمة المرور"}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
