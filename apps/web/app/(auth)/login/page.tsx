"use client";

import { useState } from "react";
import Link from "next/link";
import { isAdminRole, setSession, getAccessToken } from "@/lib/auth-client";
import { getGuestCart, clearGuestCart } from "@/lib/guest-cart";
import { analytics } from "@/lib/analytics";

export default function LoginPage() {
  const [form, setForm] = useState({ phone: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (data.success) {
        setSession(data.data.accessToken, data.data.user);
        analytics.login("email");

        const guestItems = getGuestCart();
        if (guestItems.length > 0 && !isAdminRole(data.data.user.role)) {
          try {
            await fetch("/api/cart/merge", {
              method: "POST",
              headers: { "Content-Type": "application/json", Authorization: `Bearer ${data.data.accessToken}` },
              body: JSON.stringify({ items: guestItems.map((i: { productId: number; quantity: number }) => ({ productId: i.productId, quantity: i.quantity })) }),
            });
          } catch {}
          clearGuestCart();
        }

        if (isAdminRole(data.data.user.role)) {
          window.location.href = "/dashboard";
        } else {
          window.location.href = "/";
        }
      } else {
        setError(data.message || "فشل تسجيل الدخول");
      }
    } catch {
      setError("تعذر الاتصال بالخادم");
    }

    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4" dir="rtl" style={{ background: "var(--background)" }}>
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <Link href="/" className="font-headline text-3xl font-bold" style={{ color: "var(--primary)" }}>
            سوق الزعيم
          </Link>
          <p className="mt-2" style={{ color: "var(--on-surface-variant)" }}>تسجيل الدخول إلى لوحة التحكم</p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl p-8 space-y-4" style={{ background: "var(--surface-container-lowest)", border: "1px solid var(--outline-variant)" }}
        >
          {error && (
            <div className="p-3 rounded-lg text-sm" style={{ background: "var(--error-container)", color: "var(--on-error-container)" }}>{error}</div>
          )}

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
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1" style={{ color: "var(--on-surface-variant)" }}>كلمة المرور</label>
            <input
              type="password"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="••••••"
              className="input"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="btn btn-primary w-full justify-center"
          >
            {loading ? "جاري الدخول..." : "تسجيل الدخول"}
          </button>

          <p className="text-center text-sm" style={{ color: "var(--on-surface-variant)" }}>
            ليس لديك حساب؟{" "}
            <Link href="/register" className="font-medium" style={{ color: "var(--primary)" }}>
              إنشاء حساب
            </Link>
          </p>

          
        </form>
      </div>
    </div>
  );
}
