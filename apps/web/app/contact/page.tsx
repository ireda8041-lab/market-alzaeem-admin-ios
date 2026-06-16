import { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import ContactForm from "@/components/contact/ContactForm";

const BASE = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";

export const metadata: Metadata = {
  title: "اتصل بنا - سوق الزعيم",
  description: "تواصل مع فريق سوق الزعيم. استفسارات، شكاوى، اقتراحات، أو طلبات جملة. فريق خدمة العملاء جاهز لمساعدتك على مدار الساعة.",
  openGraph: {
    title: "اتصل بنا - سوق الزعيم",
    description: "تواصل مع فريق سوق الزعيم. استفسارات، شكاوى، اقتراحات، أو طلبات جملة.",
  },
};

export default function ContactPage() {
  const contactSchema = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${BASE}/contact/#contactpage`,
    url: `${BASE}/contact`,
    name: "اتصل بنا - سوق الزعيم",
    description: "تواصل مع فريق سوق الزعيم للاستفسارات والشكاوى والاقتراحات",
    isPartOf: { "@id": `${BASE}/#website` },
    about: { "@id": `${BASE}/#organization` },
    mainEntity: {
      "@type": "ContactPoint",
      telephone: process.env.NEXT_PUBLIC_CONTACT_PHONE || "+20123456789",
      contactType: "خدمة العملاء",
      availableLanguage: ["العربية"],
      areaServed: "EG",
      hoursAvailable: [
        { "@type": "OpeningHoursSpecification", dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"], opens: "08:00", closes: "23:00" },
      ],
    },
  };

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <Script id="contact-schema" type="application/ld+json" strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactSchema) }} />

      <header className="border-b border-gray-100 bg-white shadow-sm">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-emerald-700">سوق الزعيم</Link>
          <div className="flex items-center gap-4">
            <Link href="/products" className="text-sm text-gray-600 hover:text-emerald-600">المنتجات</Link>
            <Link href="/about" className="text-sm text-gray-600 hover:text-emerald-600">من نحن</Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">اتصل بنا</h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto">
            فريق سوق الزعيم جاهز لمساعدتك. تواصل معنا لأي استفسار أو اقتراح أو شكوى.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12">
          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">أرسل لنا رسالة</h2>
            <ContactForm />
          </section>

          <section>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">معلومات الاتصال</h2>
            <div className="space-y-6">
              <InfoCard
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                }
                title="العنوان"
                content="دمياط الجديدة، محافظة دمياط، مصر"
              />
              <InfoCard
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
                }
                title="الهاتف"
                content={process.env.NEXT_PUBLIC_CONTACT_PHONE || "01000000000"}
                href={`tel:${process.env.NEXT_PUBLIC_CONTACT_PHONE || "01000000000"}`}
              />
              <InfoCard
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                }
                title="البريد الإلكتروني"
                content={process.env.NEXT_PUBLIC_CONTACT_EMAIL || "info@marketalzaeem.com"}
                href={`mailto:${process.env.NEXT_PUBLIC_CONTACT_EMAIL || "info@marketalzaeem.com"}`}
              />
              <InfoCard
                icon={
                  <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                }
                title="ساعات العمل"
                content="السبت - الخميس: 8:00 صباحاً - 11:00 مساءً"
              />
            </div>

            <div className="mt-8 bg-gray-50 rounded-2xl p-6">
              <h3 className="font-semibold text-gray-900 mb-4">خدمات الجملة (B2B)</h3>
              <p className="text-gray-600 text-sm mb-4">
                للشركات والمطاعم والفنادق، نوفر أسعار خاصة وخدمات مخصصة. تواصل مع فريق المبيعات لدينا.
              </p>
              <Link href="/b2b-apply" className="inline-flex items-center gap-2 text-emerald-600 font-semibold hover:text-emerald-700 transition-colors">
                تقديم طلب الجملة
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 18l6-6-6-6" />
                </svg>
              </Link>
            </div>

            <div className="mt-6 bg-emerald-50 rounded-2xl p-6">
              <h3 className="font-semibold text-gray-900 mb-4">تابعنا على</h3>
              <div className="flex gap-4">
                <SocialLink href={process.env.NEXT_PUBLIC_FACEBOOK_URL || "#"} label="فيسبوك">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                </SocialLink>
                <SocialLink href={process.env.NEXT_PUBLIC_INSTAGRAM_URL || "#"} label="انستغرام">
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                </SocialLink>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="bg-gray-50 py-8 text-center text-sm text-gray-400">
        <p>&copy; {new Date().getFullYear()} سوق الزعيم. جميع الحقوق محفوظة.</p>
      </footer>
    </div>
  );
}

function InfoCard({ icon, title, content, href }: { icon: React.ReactNode; title: string; content: string; href?: string }) {
  const inner = (
    <div className="flex gap-4 p-4 rounded-xl border border-gray-100 hover:border-emerald-100 hover:bg-emerald-50/50 transition-all">
      <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600 shrink-0">
        {icon}
      </div>
      <div>
        <h3 className="font-semibold text-gray-900">{title}</h3>
        <p className="text-gray-600 text-sm mt-0.5">{content}</p>
      </div>
    </div>
  );

  if (href) {
    return <a href={href} className="block no-underline">{inner}</a>;
  }
  return inner;
}

function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      aria-label={label}
      target="_blank"
      rel="noopener noreferrer"
      className="w-10 h-10 bg-white border border-gray-200 rounded-xl flex items-center justify-center text-gray-600 hover:text-emerald-600 hover:border-emerald-200 transition-all"
    >
      {children}
    </a>
  );
}
