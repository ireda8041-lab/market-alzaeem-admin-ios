"use client";

import { useState } from "react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        setStatus("success");
        setMessage(data.message);
        setEmail("");
      } else {
        setStatus("error");
        setMessage(data.message || "حدث خطأ");
      }
    } catch {
      setStatus("error");
      setMessage("حدث خطأ في الاتصال");
    }
  }

  return (
    <div className="bg-white/10 rounded-xl p-4">
      <p className="text-sm font-semibold text-white mb-2">اشترك في النشرة البريدية</p>
      <p className="text-xs text-gray-400 mb-3">أحدث العروض والتخفيضات أول بأول</p>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="email" value={email} placeholder="بريدك الإلكتروني" dir="ltr"
          onChange={(e) => setEmail(e.target.value)}
          className="flex-1 px-3 py-2 text-sm bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors"
          required
        />
        <button type="submit" disabled={status === "loading"}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-lg transition-colors disabled:opacity-50 whitespace-nowrap"
        >
          {status === "loading" ? "..." : "اشتراك"}
        </button>
      </form>
      {status === "success" && <p className="text-xs text-emerald-400 mt-2">{message}</p>}
      {status === "error" && <p className="text-xs text-red-400 mt-2">{message}</p>}
    </div>
  );
}
