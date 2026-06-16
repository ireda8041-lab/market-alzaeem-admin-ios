import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "إدارة العملاء",
  description: "إدارة وتحليل بيانات قاعدة عملاء سوق الزعيم، متابعة الطلبات والإنفاق",
};

export default function CustomersLayout({ children }: { children: React.ReactNode }) {
  return children;
}
