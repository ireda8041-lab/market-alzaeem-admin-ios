import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "سوق الزعيم - متجرك الإلكتروني الموثوق",
    template: "%s | سوق الزعيم",
  },
  description: "منتجات طازجة ومواد بقالة وجملة بأسعار مميزة. توصيل سريع لباب المنزل.",
  openGraph: {
    title: "سوق الزعيم - متجرك الإلكتروني الموثوق",
    description: "منتجات طازجة ومواد بقالة وجملة بأسعار مميزة. توصيل سريع لباب المنزل.",
    locale: "ar_EG",
    siteName: "سوق الزعيم",
  },
  robots: { index: true, follow: true },
};

export default function FrontendLayout({ children }: { children: React.ReactNode }) {
  return children;
}
