import Link from "next/link";

export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4" dir="rtl" style={{ background: "var(--surface-secondary)" }}>
      <div className="text-center max-w-md animate-fade-in">
        <div className="text-6xl mb-6">📡</div>
        <h1 className="text-2xl font-bold mb-3" style={{ color: "var(--text)" }}>لا يوجد اتصال بالإنترنت</h1>
        <p className="text-sm mb-8" style={{ color: "var(--text-secondary)" }}>
          يبدو أنك غير متصل بالشبكة. بعض الصفحات متاحة حالياً للتصفح دون اتصال.
        </p>
        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
          <Link href="/" className="btn btn-primary text-sm">الرئيسية</Link>
          <Link href="/dashboard" className="btn btn-secondary text-sm">لوحة التحكم</Link>
        </div>
        <p className="mt-8 text-xs" style={{ color: "var(--text-muted)" }}>
          سوق الزعيم - سيعمل الموقع تلقائياً عند استعادة الاتصال
        </p>
      </div>
    </div>
  );
}
