import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "إدارة المنتجات",
  description: "إدارة المنتجات والمخزون والأسعار والفئات في سوق الزعيم",
};

export default function ProductsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
