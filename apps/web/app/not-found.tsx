import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4" dir="rtl">
      <div className="text-center max-w-lg">
        <div className="text-9xl font-extrabold text-emerald-200 mb-4">404</div>
        <h1 className="text-3xl font-bold text-gray-900 mb-3">عذراً، الصفحة غير موجودة</h1>
        <p className="text-gray-500 mb-8 leading-relaxed">
          ربما تم نقل الصفحة أو حذفها. تحقق من الرابط أو عد إلى الصفحة الرئيسية.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link href="/" className="px-8 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-colors shadow-sm">
            الرئيسية
          </Link>
          <Link href="/products" className="px-8 py-3 bg-white text-gray-700 rounded-xl font-semibold border border-gray-300 hover:border-emerald-500 transition-colors">
            تصفح المنتجات
          </Link>
          <Link href="/contact" className="px-8 py-3 bg-white text-gray-700 rounded-xl font-semibold border border-gray-300 hover:border-emerald-500 transition-colors">
            تواصل معنا
          </Link>
        </div>
      </div>
    </div>
  );
}
