import { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import InfoPageLayout from "@/components/shared/InfoPageLayout";

const BASE = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";

export const metadata: Metadata = {
  title: "الشروط والأحكام - سوق الزعيم",
  description: "الشروط والأحكام لاستخدام منصة سوق الزعيم الإلكترونية.",
};

export default function TermsPage() {
  const webpageSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${BASE}/terms/#webpage`,
    url: `${BASE}/terms`,
    name: "الشروط والأحكام - سوق الزعيم",
    description: "الشروط والأحكام لاستخدام منصة سوق الزعيم الإلكترونية.",
    isPartOf: { "@id": `${BASE}/#website` },
    about: { "@id": `${BASE}/#organization` },
  };
  const sections = [
    { title: "قبول الشروط", body: "باستخدامك لمنصة سوق الزعيم، فإنك توافق على الالتزام بهذه الشروط والأحكام بشكل كامل." },
    { title: "الحسابات", body: "أنت مسؤول عن الحفاظ على سرية حسابك وكلمة المرور الخاصة بك. يجب أن تكون المعلومات المقدمة دقيقة وكاملة." },
    { title: "الطلبات", body: "جميع الطلبات تخضع للتوفر والتأكيد. نحتفظ بالحق في رفض أو إلغاء أي طلب في أي وقت." },
    { title: "الأسعار", body: "الأسعار قابلة للتغيير دون إشعار مسبق. الأسعار المعروضة تشمل ضريبة القيمة المضافة حيثما ينطبق ذلك." },
    { title: "الدفع", body: "نقبل الدفع نقداً عند الاستلام، والبطاقات الائتمانية، والتحويل البنكي. للعملاء التجاريين، نوفر خيار الدفع الآجل." },
    { title: "التوصيل", body: "نوصل الطلبات إلى العنوان المحدد. قد تختلف رسوم التوصيل حسب المنطقة. نحن غير مسؤولين عن التأخير الناتج عن ظروف خارجة عن إرادتنا." },
    { title: "الإلغاء والإرجاع", body: "تقدر تلغي الطلب قبل ما نبدأ تجهيزه. لو المنتج وصلك بايظ أو مش مطابق، تقدر تطلب استبدال أو استرداد خلال 24 ساعة." },
    { title: "الملكية الفكرية", body: "جميع المحتويات والعلامات التجارية والشعارات على المنصة هي ملك لسوق الزعيم ولا يجوز استخدامها دون إذن." },
    { title: "تعديل الشروط", body: "نحتفظ بالحق في تعديل هذه الشروط في أي وقت. استمرار استخدامك للمنصة يعني موافقتك على التعديلات." },
  ];

  return (
    <InfoPageLayout>
      <Script id="terms-webpage" type="application/ld+json" strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webpageSchema) }} />

      <h1 className="text-4xl font-bold text-gray-900 mb-4">الشروط والأحكام</h1>
      <p className="text-gray-500 mb-10">آخر تحديث: {new Date().toLocaleDateString("ar-EG")}</p>
      <div className="space-y-8">
        {sections.map((s, i) => (
          <div key={i}>
            <h2 className="text-xl font-bold text-gray-800 mb-2">{i + 1}. {s.title}</h2>
            <p className="text-gray-600 leading-relaxed">{s.body}</p>
          </div>
        ))}
      </div>
    </InfoPageLayout>
  );
}
