import Link from "next/link";

export default function DashboardNotFound() {
  return (
    <div className="flex items-center justify-center py-20" dir="rtl">
      <div className="text-center max-w-md">
        <div className="text-9xl font-extrabold text-primary/20 mb-4">404</div>
        <h1 className="font-headline text-3xl font-bold text-on-surface mb-3">
          لم نجد الصفحة
        </h1>
        <p className="text-on-surface-variant mb-8 leading-relaxed">
          عذراً، الصفحة التي تبحث عنها غير موجودة في لوحة التحكم.
          قد تكون صلاحياتك غير كافية أو تم نقل الصفحة أو حذفها.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/dashboard"
            className="px-8 py-3 bg-primary text-on-primary rounded-xl font-bold hover:opacity-90 transition-all shadow-sm"
          >
            العودة للوحة التحكم
          </Link>
          <Link
            href="/"
            className="px-8 py-3 bg-surface-container-lowest text-on-surface rounded-xl font-semibold border border-outline-variant/60 hover:border-primary/40 transition-all"
          >
            الرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}
