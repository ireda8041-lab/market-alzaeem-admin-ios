import "./globals.css";
import Script from "next/script";
import { Noto_Sans_Arabic, Cairo } from "next/font/google";
import ToastWrapper from "@/components/ToastWrapper";

const notoSansArabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-headline",
  display: "swap",
});

const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";

export const metadata = {
  metadataBase: new URL(baseUrl),
  title: {
    default: "سوق الزعيم - متجرك الإلكتروني الموثوق",
    template: "%s | سوق الزعيم",
  },
  description: "اطلب المنتجات الطازجة والمواد البقالة والجملة من سوق الزعيم. توصيل سريع لباب المنزل.",
  keywords: ["سوق الزعيم", "متجر الكتروني", "توصيل بقالة", "دمياط الجديدة", "تسوق اونلاين"],
  openGraph: {
    title: "سوق الزعيم - متجرك الإلكتروني الموثوق",
    description: "اطلب المنتجات الطازجة والمواد البقالة والجملة من سوق الزعيم. توصيل سريع لباب المنزل.",
    type: "website",
    locale: "ar_EG",
    siteName: "سوق الزعيم",
    url: process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com",
    images: [{ url: "/og-image.svg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "سوق الزعيم",
    description: "منتجات طازجة ومواد بقالة وجملة، توصيل لباب البيت.",
    images: ["/og-image.svg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com",
  },
  verification: {
    google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION || "",
  },
  other: {
    "application-name": "سوق الزعيم",
    "apple-mobile-web-app-title": "سوق الزعيم",
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "default",
  },
};

import { organizationSchema, websiteSchema } from "@/lib/schema";
import ClientOnly from "@/components/ClientOnly";

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const gaId = process.env.NEXT_PUBLIC_GA_ID || "";

  return (
    <html lang="ar" dir="rtl" className={`${notoSansArabic.variable} ${cairo.variable}`}>
      <head>
        <link rel="icon" href="/icon.svg" type="image/svg+xml" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png.svg" />
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#faf5ee" />
        <meta name="mobile-web-app-capable" content="yes" />
        {(process.env.NEXT_PUBLIC_GA_ID || process.env.NEXT_PUBLIC_FCM_VAPID_KEY) && (
          <>
            {process.env.NEXT_PUBLIC_GA_ID && <link rel="preconnect" href="https://www.googletagmanager.com" />}
            {process.env.NEXT_PUBLIC_GA_ID && <link rel="preconnect" href="https://www.google-analytics.com" />}
            {process.env.NEXT_PUBLIC_FCM_VAPID_KEY && <link rel="preconnect" href="https://fcm.googleapis.com" />}
            {process.env.NEXT_PUBLIC_APP_URL && <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_APP_URL} />}
          </>
        )}
      </head>
      <body className="antialiased">
        <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:right-3 focus:z-[100] focus:px-5 focus:py-2.5 focus:bg-emerald-600 focus:text-white focus:rounded-xl focus:shadow-lg focus:outline-none focus:text-sm focus:font-semibold">
          تخطي إلى المحتوى الرئيسي
        </a>
        <div id="main-content" className="contents">
          <ToastWrapper>{children}</ToastWrapper>
        </div>
        <ClientOnly component="PwaRegister" />
        <ClientOnly component="FirebaseMessaging" />
        <Script id="schema-organization" type="application/ld+json" strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema()) }} />
        <Script id="schema-website" type="application/ld+json" strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema()) }} />
        {gaId && (
          <>
            <Script strategy="afterInteractive" src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} />
            <Script id="google-analytics" strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
                  window.dataLayer = window.dataLayer || [];
                  function gtag(){dataLayer.push(arguments);}
                  gtag('js', new Date());
                  gtag('config', '${gaId}', { page_path: window.location.pathname });
                `,
              }}
            />
          </>
        )}
      </body>
    </html>
  );
}
