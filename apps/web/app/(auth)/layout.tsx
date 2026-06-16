import type { Metadata } from "next";

export const metadata: Metadata = {
  title: {
    default: "تسجيل الدخول - سوق الزعيم",
    template: "%s - سوق الزعيم",
  },
  description: "تسجيل الدخول إلى حسابك في سوق الزعيم لمتابعة طلباتك وإدارة عنوانينك والمفضلة.",
  openGraph: {
    title: "تسجيل الدخول - سوق الزعيم",
    description: "تسجيل الدخول إلى حسابك في سوق الزعيم لمتابعة طلباتك وإدارة عنوانينك والمفضلة.",
    locale: "ar_EG",
    siteName: "سوق الزعيم",
  },
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
