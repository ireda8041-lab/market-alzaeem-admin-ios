import Link from "next/link";

export default function InfoPageLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <header className="border-b border-gray-100 bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-emerald-700" aria-label="سوق الزعيم - الرئيسية">سوق الزعيم</Link>
          <nav className="flex items-center gap-4" aria-label="التنقل الرئيسي">
            <Link href="/products" className="text-sm text-gray-600 hover:text-emerald-600 transition-colors">المنتجات</Link>
            <Link href="/about" className="text-sm text-gray-600 hover:text-emerald-600 transition-colors">من نحن</Link>
            <Link href="/contact" className="text-sm text-gray-600 hover:text-emerald-600 transition-colors">اتصل بنا</Link>
          </nav>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-16">
        {children}
      </main>

      <footer className="bg-gray-50 py-8 text-center text-sm text-gray-400" role="contentinfo">
        <p>&copy; {new Date().getFullYear()} سوق الزعيم. جميع الحقوق محفوظة.</p>
      </footer>
    </div>
  );
}
