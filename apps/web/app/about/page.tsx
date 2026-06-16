import { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import InfoPageLayout from "@/components/shared/InfoPageLayout";

const BASE = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";

export const metadata: Metadata = {
  title: "من نحن - سوق الزعيم",
  description: "تعرف على سوق الزعيم - منصتك الموثوقة للمنتجات الطازجة والمواد الغذائية والجملة.",
};

export default function AboutPage() {
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: BASE },
      { "@type": "ListItem", position: 2, name: "من نحن", item: `${BASE}/about` },
    ],
  };
  const webpageSchema = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${BASE}/about/#webpage`,
    url: `${BASE}/about`,
    name: "من نحن - سوق الزعيم",
    description: "تعرف على سوق الزعيم - منصتك الموثوقة للمنتجات الطازجة والمواد الغذائية والجملة.",
    isPartOf: { "@id": `${BASE}/#website` },
    about: { "@id": `${BASE}/#organization` },
  };

  return (
    <InfoPageLayout>
      <Script id="about-breadcrumb" type="application/ld+json" strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <Script id="about-webpage" type="application/ld+json" strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webpageSchema) }} />

      <h1 className="text-4xl font-bold text-gray-900 mb-6">من نحن</h1>

      <div className="prose prose-lg max-w-none text-gray-700 leading-relaxed space-y-6">
        <p>
          سوق الزعيم هو منصتك المتكاملة للتسوق الإلكتروني. نوفر منتجات طازجة، مواد غذائية، ومستلزمات منزلية بجودة عالية وأسعار تنافسية.
        </p>

        <div className="bg-emerald-50 rounded-2xl p-8 my-10">
          <h2 className="text-2xl font-bold text-emerald-800 mb-4">رؤيتنا</h2>
          <p className="text-emerald-700">إننا نكون الخيار الأول للتسوق الإلكتروني في مصر، بنجمع بين الجودة والسرعة والخدمة المتميزة.</p>
        </div>

        <h2 className="text-2xl font-bold text-gray-900 mt-10">ماذا نقدم؟</h2>
        <ul className="list-disc list-inside space-y-3">
          <li><strong>منتجات طازجة:</strong> فواكه، خضروات، لحوم، ألبان وأجبان طازجة يومياً.</li>
          <li><strong>مواد غذائية:</strong> مجموعة واسعة من المواد الغذائية والمعلبات والمشروبات.</li>
          <li><strong>مستلزمات منزلية:</strong> كل ما تحتاجه لمنزلك من منظفات وأدوات.</li>
          <li><strong>الجملة للشركات:</strong> أسعار خاصة وخدمات مخصصة للمطاعم والمتاجر والشركات.</li>
          <li><strong>توصيل سريع:</strong> نصل إليك أينما كنت وفي أسرع وقت.</li>
        </ul>

        <h2 className="text-2xl font-bold text-gray-900 mt-10">لماذا تختارنا؟</h2>
        <div className="grid sm:grid-cols-2 gap-6 mt-4">
          {[
            { icon: "✅", title: "جودة مضمونة", desc: "نختار منتجاتنا بعناية لضمان أعلى مستويات الجودة." },
            { icon: "🚀", title: "توصيل سريع", desc: "نظام توصيل متطور يضمن وصول طلبك في الوقت المحدد." },
            { icon: "💰", title: "أسعار تنافسية", desc: "أسعار مناسبة للجميع مع عروض وخصومات مستمرة." },
            { icon: "📱", title: "تطبيق سهل", desc: "تطبيق بسيط وسريع يخليك تطلب في ثوانٍ." },
            { icon: "🏢", title: "خدمات الأعمال", desc: "حلول متكاملة للشركات والمطاعم بأسعار الجملة." },
            { icon: "🎧", title: "دعم متواصل", desc: "فريق دعم جاهز لمساعدتك على مدار الساعة." },
          ].map((item) => (
            <div key={item.title} className="flex gap-4 p-4 rounded-xl border border-gray-100">
              <span className="text-2xl">{item.icon}</span>
              <div>
                <h3 className="font-semibold text-gray-800">{item.title}</h3>
                <p className="text-sm text-gray-500">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-gray-900 text-white rounded-2xl p-8 mt-10 text-center">
          <h2 className="text-2xl font-bold mb-4">جاهز للبدء؟</h2>
          <p className="text-gray-300 mb-6">حمل التطبيق الآن وابدأ التسوق</p>
          <div className="flex gap-4 justify-center">
            <Link href="/register" className="px-6 py-3 bg-emerald-600 rounded-xl font-semibold hover:bg-emerald-700">إنشاء حساب</Link>
            <Link href="/products" className="px-6 py-3 bg-white text-gray-900 rounded-xl font-semibold hover:bg-gray-100">تصفح المنتجات</Link>
          </div>
        </div>
      </div>
    </InfoPageLayout>
  );
}
