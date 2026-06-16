import { Suspense, lazy } from "react";
import Link from "next/link";
import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { successResponse } from "@/lib/api-response";

const FeaturedProductsSlider = lazy(() => import("@/components/frontend/FeaturedProductsSlider"));
const CategoryGrid = lazy(() => import("@/components/frontend/CategoryGrid"));
const Testimonials = lazy(() => import("@/components/frontend/Testimonials"));
const Footer = lazy(() => import("@/components/frontend/Footer"));

export const metadata: Metadata = {
  title: "سوق الزعيم - متجرك الإلكتروني الموثوق",
  description: "منتجات طازجة ومواد بقالة وجملة بأسعار مميزة. توصيل سريع لباب المنزل.",
  openGraph: {
    title: "سوق الزعيم - متجرك الإلكتروني الموثوق",
    description: "منتجات طازجة ومواد بقالة وجملة بأسعار مميزة. توصيل سريع لباب المنزل.",
    type: "website",
    locale: "ar_EG",
  },
};

export default async function Home() {
  const [featuredProducts, categories, banners] = await Promise.all([
    prisma.product.findMany({
      where: { isFeatured: true, isActive: true },
      take: 8,
      include: { images: { take: 1 }, category: true },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      take: 12,
      include: { products: { where: { isActive: true }, take: 4 } },
    }),
    prisma.banner.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
  ]);

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <header className="sticky top-0 z-50 bg-surface-container-low/80 backdrop-blur-md border-b border-outline-variant">
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/" className="text-2xl font-bold text-primary">
            سوق الزعيم
          </Link>
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/#categories" className="text-on-surface hover:text-primary transition-colors">
              الأقسام
            </Link>
            <Link href="/#offers" className="text-on-surface hover:text-primary transition-colors">
              العروض
            </Link>
            <Link href="/about" className="text-on-surface hover:text-primary transition-colors">
              عن المتجر
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/login" className="btn btn-ghost btn-sm">
              دخول
            </Link>
            <Link href="/register" className="btn btn-primary btn-sm">
              حساب جديد
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 space-y-12">
        {banners.length > 0 && (
          <section className="rounded-xl overflow-hidden">
            <div className="relative h-64 md:h-80 bg-surface-container">
              <img
                src={banners[0].imageUrl || "/placeholder-banner.jpg"}
                alt={banners[0].title || "بانر المتجر"}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                <h2 className="text-3xl font-bold text-white drop-shadow-lg">
                  {banners[0].title || "أهلاً بك في سوق الزعيم"}
                </h2>
              </div>
            </div>
          </section>
        )}

        <section>
          <h2 id="offers" className="text-2xl font-bold mb-6 text-on-surface">
            المنتجات المميزة
          </h2>
          <Suspense fallback={<div className="h-64 bg-surface-container rounded-xl animate-pulse" />}>
            <FeaturedProductsSlider products={featuredProducts} />
          </Suspense>
        </section>

        <section id="categories">
          <h2 className="text-2xl font-bold mb-6 text-on-surface">
            تسوق حسب الفئة
          </h2>
          <Suspense fallback={<div className="h-48 bg-surface-container rounded-xl animate-pulse" />}>
            <CategoryGrid categories={categories} />
          </Suspense>
        </section>

        <section>
          <h2 className="text-2xl font-bold mb-6 text-on-surface">
            آراء عملائنا
          </h2>
          <Suspense fallback={<div className="h-48 bg-surface-container rounded-xl animate-pulse" />}>
            <Testimonials />
          </Suspense>
        </section>
      </main>

      <Suspense fallback={<div className="h-64 bg-surface-container" />}>
        <Footer />
      </Suspense>
    </div>
  );
}