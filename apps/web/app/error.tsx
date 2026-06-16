"use client";

import Link from "next/link";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4" dir="rtl" style={{ background: "var(--background)", color: "var(--on-surface)" }}>
      <div className="text-center max-w-lg">
        <div className="text-9xl font-extrabold mb-4" style={{ color: "var(--outline-variant)" }}>500</div>
        <h1 className="text-3xl font-bold mb-3" style={{ color: "var(--on-surface)" }}>حدث خطأ غير متوقع</h1>
        <p className="mb-8 leading-relaxed" style={{ color: "var(--on-surface-variant)" }}>
           حصل خطأ أثناء تحميل الصفحة. حاول تاني أو تواصل مع الدعم الفني.
        </p>
        {process.env.NODE_ENV === "development" && (
          <p className="text-xs mb-4 font-mono p-3 rounded-lg text-left" style={{ color: "var(--error)", background: "var(--error-container)", direction: "ltr" }}>
            {error.message}
          </p>
        )}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button onClick={reset} className="px-8 py-3 rounded-xl font-semibold transition-colors shadow-sm" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>
            إعادة المحاولة
          </button>
          <Link href="/" className="px-8 py-3 rounded-xl font-semibold border transition-colors" style={{ background: "var(--surface-container-lowest)", color: "var(--on-surface)", borderColor: "var(--outline-variant)" }}>
            الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
