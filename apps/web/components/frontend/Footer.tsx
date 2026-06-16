"use client";

export default function Footer() {
  return (
    <footer className="bg-surface-container-low text-on-surface-variant py-12 mt-16" dir="rtl">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div>
            <h3 className="font-bold text-lg text-on-surface mb-4">سوق الزعيم</h3>
            <p className="text-sm">
              متجرك الإلكتروني الموثوق للمنتجات الطازجة والمواد البقالة والجملة.
              توصيل سريع لباب المنزل.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-on-surface mb-3">روابط سريعة</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="/#categories" className="hover:text-primary transition-colors">الأقسام</a></li>
              <li><a href="/#offers" className="hover:text-primary transition-colors">العروض</a></li>
              <li><a href="/about" className="hover:text-primary transition-colors">عن المتجر</a></li>
              <li><a href="/contact" className="hover:text-primary transition-colors">اتصل بنا</a></li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-on-surface mb-3">خدمة العملاء</h4>
            <ul className="space-y-2 text-sm">
              <li><a href="/privacy" className="hover:text-primary transition-colors">سياسة الخصوصية</a></li>
              <li><a href="/terms" className="hover:text-primary transition-colors">شروط الاستخدام</a></li>
              <li><a href="/shipping" className="hover:text-primary transition-colors">الشحن والتوصيل</a></li>
              <li><a href="/returns" className="hover:text-primary transition-colors">سياسة الإرجاع</a></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-outline-variant mt-8 pt-6 text-center text-xs">
          <p>&copy; {new Date().getFullYear()} سوق الزعيم. جميع الحقوق محفوظة.</p>
        </div>
      </div>
    </footer>
  );
}