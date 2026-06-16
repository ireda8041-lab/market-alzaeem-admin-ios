import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "إدارة المبيعات",
  description: "تتبع وتحليل جميع طلبات المتجر، إدارة حالات الطلبات والمدفوعات والفروع",
};

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
