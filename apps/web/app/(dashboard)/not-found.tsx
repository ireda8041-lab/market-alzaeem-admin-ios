import Link from "next/link";

export default function DashboardNotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4" dir="rtl" style={{ background: "var(--surface-secondary)" }}>
      <div className="text-center max-w-lg">
        <div className="text-9xl font-extrabold mb-4" style={{ color: "var(--brand)" }}>404</div>
        <h1 className="text-3xl font-bold mb-3" style={{ color: "var(--on-surface)" }}>عذراً، الصفحة غير موجودة</h1>
        <p className="mb-8 leading-relaxed" style={{ color: "var(--text-muted)" }}>
          الصفحة التي تبحث عنها غير متوفرة في لوحة التحكم. قد تكون صلاحياتك غير كافية أو تم نقل الصفحة.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard"
            className="px-8 py-3 rounded-xl font-semibold transition-colors shadow-sm"
            style={{ background: "var(--brand)", color: "white" }}
          >
            العودة للوحة التحكم
          </Link>
          <Link
            href="/"
            className="px-8 py-3 rounded-xl font-semibold transition-colors"
            style={{ background: "var(--surface-container-lowest)", color: "var(--on-surface)", border: "1px solid var(--border)" }}
          >
            الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
