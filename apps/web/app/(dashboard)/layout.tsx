import type { Metadata } from "next";
import { ErrorBoundary } from "@/components/shared/ErrorBoundary";

export const metadata: Metadata = {
  title: {
    default: "لوحة التحكم - سوق الزعيم",
    template: "%s - سوق الزعيم",
  },
  description: "لوحة تحكم سوق الزعيم لإدارة المنتجات والطلبات والعملاء",
  robots: { index: false, follow: false },
};

export default function DashboardGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <ErrorBoundary>
      {children}
    </ErrorBoundary>
  );
}
