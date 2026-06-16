"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="ar" dir="rtl">
      <head><meta charSet="utf-8" /><title>خطأ - سوق الزعيم</title></head>
      <body className="antialiased" style={{ background: "var(--background)" }}>
        <div className="min-h-screen flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <div className="w-20 h-20 rounded-3xl flex items-center justify-center mx-auto mb-6" style={{ background: "var(--error-container)" }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: "var(--error)" }}><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            </div>
            <h1 className="text-2xl font-bold mb-2" style={{ color: "var(--on-surface)" }}>حدث خطأ غير متوقع</h1>
            <p className="mb-8" style={{ color: "var(--on-surface-variant)" }}>نأسف للإزعاج، يرجى المحاولة مرة أخرى.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button onClick={reset} className="px-8 py-3 rounded-xl font-semibold transition-all" style={{ background: "var(--primary)", color: "var(--on-primary)" }}>إعادة المحاولة</button>
              <a href="/" className="px-8 py-3 rounded-xl font-semibold border transition-colors text-center" style={{ background: "var(--surface-container-lowest)", color: "var(--on-surface)", borderColor: "var(--outline-variant)" }}>الرئيسية</a>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
