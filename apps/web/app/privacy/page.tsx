import { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import InfoPageLayout from "@/components/shared/InfoPageLayout";

const BASE = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";

export const metadata: Metadata = {
  title: "سياسة الخصوصية - سوق الزعيم",
  description: "سياسة الخصوصية لسوق الزعيم - كيف نحمي بياناتك ونتعامل مع معلوماتك الشخصية.",
};

export default function PrivacyPage() {
  const webpageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${BASE}/privacy/#webpage`,
    url: `${BASE}/privacy`,
    name: "سياسة الخصوصية - سوق الزعيم",
    description: "سياسة الخصوصية لسوق الزعيم - كيف نحمي بياناتك ونتعامل مع معلوماتك الشخصية.",
    isPartOf: { "@id": `${BASE}/#website` },
    about: { "@id": `${BASE}/#organization` },
  };
  const sections = [
    { title: "جمع المعلومات", body: "نجمع المعلومات التي تقدمها لنا عند التسجيل أو تقديم طلب، مثل الاسم ورقم الجوال والعنوان." },
    { title: "استخدام المعلومات", body: "نستخدم معلوماتك لمعالجة طلباتك، وتحسين خدماتنا، وإرسال إشعارات متعلقة بطلباتك." },
    { title: "حماية البيانات", body: "نطبق إجراءات أمنية صارمة لحماية بياناتك من الوصول غير المصرح به أو التعديل أو الإفصاح." },
    { title: "مشاركة المعلومات", body: "لا نبيع أو نشارك معلوماتك الشخصية مع أطراف خارجية، باستثناء ما يلزم لتوصيل طلباتك (مثل شركات التوصيل)." },
    { title: "ملفات تعريف الارتباط", body: "نستخدم ملفات تعريف الارتباط عشان نحسن تجربة التصفح ونتذكر تفضيلاتك. تقدر تعطلها من إعدادات المتصفح." },
    { title: "حقوق المستخدم", body: "تقدر تطلب تعديل أو حذف بياناتك الشخصية في أي وقت عن طريق التواصل معانا." },
    { title: "التحديثات", body: "ممكن نحدث سياسة الخصوصية من وقت للتاني. هننشر أي تغييرات على الصفحة دي." },
  ];

  return (
    <InfoPageLayout>
      <Script id="privacy-webpage" type="application/ld+json" strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webpageSchema) }} />

      <h1 className="text-4xl font-bold text-gray-900 mb-4">سياسة الخصوصية</h1>
      <p className="text-gray-500 mb-10">آخر تحديث: {new Date().toLocaleDateString("ar-EG")}</p>
      <div className="space-y-8">
        {sections.map((s, i) => (
          <div key={i}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">{i + 1}. {s.title}</h2>
            <p className="text-gray-600 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
      <div className="mt-12 p-6 bg-gray-50 rounded-2xl">
        <h2 className="text-xl font-bold text-gray-800 mb-2">اتصل بنا</h2>
        <p className="text-gray-600">لأي استفسارات حول سياسة الخصوصية: <a href="mailto:info@marketalzaeem.com" className="text-emerald-600">info@marketalzaeem.com</a></p>
      </div>
    </InfoPageLayout>
  );
}
