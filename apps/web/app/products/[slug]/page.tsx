import { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import Script from "next/script";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import ProductPrice from "@/components/shared/ProductPrice";
import AddToCartButton from "@/components/shared/AddToCartButton";
import ProductGallery from "@/components/shared/ProductGallery";
import DOMPurify from "dompurify";
import { productSchema } from "@/lib/schema";
import ProductViewTracker from "@/components/shared/ProductViewTracker";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { OR: [{ slug }, { id: parseInt(slug) || 0 }] },
    select: { name: true, shortDescription: true, imageUrl: true },
  });
  if (!product) return { title: "المنتج مش موجود" };
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";
  return {
    title: `${product.name} - سوق الزعيم`,
    description: product.shortDescription || `${product.name} - متوفر في سوق الزعيم`,
    alternates: { canonical: `/products/${slug}` },
    keywords: [`${product.name}`, "تسوق اونلاين", "سوق الزعيم", "منتجات", "بقالة"],
    openGraph: {
      title: product.name,
      description: product.shortDescription || `${product.name} - متوفر في سوق الزعيم`,
      images: product.imageUrl ? [{ url: product.imageUrl, width: 600, height: 600 }] : [],
      locale: "ar_EG",
      siteName: "سوق الزعيم",
    },
    twitter: {
      card: "summary_large_image",
      title: product.name,
      description: product.shortDescription || `${product.name} - متوفر في سوق الزعيم`,
      images: product.imageUrl ? [product.imageUrl] : [],
    },
  };
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await prisma.product.findFirst({
    where: { OR: [{ slug }, { id: parseInt(slug) || 0 }], isActive: true },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      category: { select: { id: true, name: true, slug: true } },
    },
  });

  if (!product) notFound();

  const allImages = product.images.length > 0
    ? product.images.map((i) => i.url)
    : product.imageUrl ? [product.imageUrl] : [];

  const relatedProducts = await prisma.product.findMany({
    where: { categoryId: product.categoryId, id: { not: product.id }, isActive: true },
    select: { id: true, name: true, slug: true, price: true, imageUrl: true, wholesalePrice: true, stock: true },
    take: 6, orderBy: { createdAt: "desc" },
  });

  const inStock = product.stock > 0;

  const [reviewStats, recentReviews] = await Promise.all([
    prisma.productReview.aggregate({
      where: { productId: product.id, isApproved: true },
      _avg: { rating: true },
      _count: true,
    }),
    prisma.productReview.findMany({
      where: { productId: product.id, isApproved: true },
      include: { user: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const productSchemaData = productSchema({
    id: product.id, name: product.name, slug: product.slug,
    description: product.description, shortDescription: product.shortDescription,
    imageUrl: product.imageUrl,
    price: product.price, discountedPrice: product.discountedPrice,
    wholesalePrice: product.wholesalePrice,
    stock: product.stock, sku: product.sku, unit: product.unit,
    category: { name: product.category?.name || "" },
    averageRating: Math.round((reviewStats._avg.rating || 0) * 10) / 10,
    totalReviews: reviewStats._count,
    reviews: recentReviews.map((r) => ({
      id: r.id, rating: r.rating, comment: r.comment,
      author: r.user?.name || "زائر",
      datePublished: r.createdAt.toISOString(),
    })),
  });

  return (
    <div className="min-h-screen bg-white" dir="rtl">
      <header className="border-b border-gray-100 bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="text-xl font-bold text-emerald-700">سوق الزعيم</Link>
          <nav className="flex gap-6" aria-label="القائمة الرئيسية">
            <Link href="/products" className="text-sm text-gray-600 hover:text-emerald-600" aria-label="صفحة المنتجات">المنتجات</Link>
            <Link href="/login" className="text-sm text-gray-600 hover:text-emerald-600" aria-label="تسجيل الدخول">تسجيل الدخول</Link>
            <Link href="/register" className="text-sm text-emerald-600 font-medium" aria-label="إنشاء حساب جديد">حساب جديد</Link>
          </nav>
        </div>
      </header>

      <ProductViewTracker productId={product.id} productName={product.name} price={product.price} />
      <main id="main-content" className="max-w-7xl mx-auto px-4 py-8">
        <Script id="product-schema" type="application/ld+json" strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(productSchemaData) }} />
        <Script id="breadcrumb-schema" type="application/ld+json" strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "الرئيسية", item: `${process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com"}/` },
              { "@type": "ListItem", position: 2, name: "المنتجات", item: `${process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com"}/products` },
              { "@type": "ListItem", position: 3, name: product.name },
            ],
          })}} />
        <nav className="text-sm text-gray-400 mb-6">
          <Link href="/" className="hover:text-emerald-600">الرئيسية</Link>
          <span className="mx-2">/</span>
          <Link href="/products" className="hover:text-emerald-600">المنتجات</Link>
          <span className="mx-2">/</span>
          {product.category && (
            <>
              <Link href={`/products?category=${encodeURIComponent(product.category.name)}`} className="hover:text-emerald-600">{product.category.name}</Link>
              <span className="mx-2">/</span>
            </>
          )}
          <span className="text-gray-600">{product.name}</span>
        </nav>

        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          <div>
            <ProductGallery
              images={allImages.map((url) => ({ url, alt: product.name }))}
              productName={product.name}
            />
          </div>

          <div className="space-y-4">
            {product.category && (
              <Link href={`/products?category=${encodeURIComponent(product.category.name)}`} className="text-sm text-emerald-600 font-medium">{product.category.name}</Link>
            )}
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">{product.name}</h1>

            <ProductPrice price={product.price} wholesalePrice={product.wholesalePrice} size="lg" />

            <div className="flex items-center gap-3">
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${inStock ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                {inStock ? `متوفر (${product.stock})` : "غير متوفر"}
              </span>
              {product.isFeatured && (
                <span className="px-3 py-1 bg-purple-50 text-purple-700 rounded-full text-sm font-medium">مميز</span>
              )}
            </div>

            {product.shortDescription && (
              <p className="text-gray-600 leading-relaxed">{product.shortDescription}</p>
            )}
            {product.description && (
              <div className="prose prose-sm max-w-none text-gray-600 mt-4" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(product.description) }} />
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-4">
              <AddToCartButton productId={product.id} name={product.name} price={product.price} imageUrl={product.imageUrl} slug={product.slug} className="flex-1 text-center py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-colors shadow-sm" aria-label={`أضف ${product.name} للسلة`}>
                أضف للسلة
              </AddToCartButton>
              <Link href="/wishlist" className="flex-1 text-center py-3 bg-white border-2 border-gray-200 text-gray-700 rounded-xl font-semibold hover:border-emerald-300 hover:text-emerald-600 transition-colors flex items-center justify-center gap-2" aria-label={`أضف ${product.name} للمفضلة`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
                أضف للمفضلة
              </Link>
              <Link href={`https://wa.me/20123456789?text=${encodeURIComponent(`استفسار عن: ${product.name}`)}`} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-3 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-colors flex items-center justify-center gap-2" aria-label={`استفسار عن ${product.name} عبر واتساب`}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.125 1.758-.722 2.006-1.413.248-.692.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.894 17.294c-.248.5-.669.722-1.164.497-.347-.149-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 00-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.125 1.758-.722 2.006-1.413.248-.692.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347z"/></svg>
                واتساب
              </Link>
            </div>

            <div className="flex gap-6 pt-2 text-sm text-gray-500">
              {product.sku && <span>الكود: {product.sku}</span>}
              {product.barcode && <span>الباركود: {product.barcode}</span>}
            </div>
          </div>
        </div>

        {relatedProducts.length > 0 && (
          <section className="mt-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-6">منتجات مشابهة</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {relatedProducts.map((p) => (
                <Link key={p.id} href={`/products/${p.slug || p.id}`} className="group bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md hover:border-emerald-200 transition-all">
                  <div className="aspect-square bg-gray-50 rounded-xl mb-3 flex items-center justify-center overflow-hidden">
                    {p.imageUrl ? (
                      <Image src={p.imageUrl} alt={p.name} width={150} height={150} className="w-full h-full object-contain p-2" />
                    ) : (
                      <span className="text-3xl text-gray-300" aria-hidden="true" role="img" aria-label={p.name}>📦</span>
                    )}
                  </div>
                  <p className="text-sm font-medium text-gray-800 line-clamp-1">{p.name}</p>
                  <ProductPrice price={p.price} wholesalePrice={p.wholesalePrice} showBadge={false} size="sm" />
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="mt-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">التقييمات</h2>
          <div id="reviews-container" data-product-id={product.id} className="bg-white rounded-2xl border border-gray-100 p-6">
            <p className="text-gray-400 text-center py-8">جاري تحميل التقييمات...</p>
          </div>
          <script dangerouslySetInnerHTML={{ __html: `(function(){var c=document.getElementById('reviews-container');var pid=c.getAttribute('data-product-id');fetch('/api/products/'+pid+'/reviews').then(r=>r.json()).then(d=>{if(!d.success)return;var avg=d.data.averageRating;var total=d.data.totalReviews;var reviews=d.data.reviews;var h='';if(total>0){h+='<div class="flex items-center gap-3 mb-6"><div class="text-3xl font-bold text-gray-800">'+avg+'</div><div><div class="text-amber-500 text-lg">'+'★'.repeat(Math.round(avg))+'☆'.repeat(5-Math.round(avg))+'</div><div class="text-sm text-gray-400">'+total+' تقييم</div></div></div>';reviews.forEach(function(r){var safeName=r.user?r.user.name.replace(/[<>"']/g,''):'زائر';var safeComment=r.comment?r.comment.replace(/[<>"']/g,''):'';h+='<div class="border-t border-gray-100 py-4"><div class="flex items-center justify-between mb-1"><span class="font-semibold text-sm text-gray-800">'+safeName+'</span><span class="text-amber-500 text-sm">'+'★'.repeat(r.rating)+'☆'.repeat(5-r.rating)+'</span></div>'+(safeComment?'<p class="text-sm text-gray-600">'+safeComment+'</p>':'')+'<p class="text-xs text-gray-400 mt-1">'+new Date(r.createdAt).toLocaleDateString('ar-EG')+'</p></div>';});}else{h='<p class="text-gray-400 text-center py-4">مافيش تقييمات لحد دلوقتي. كن أول من يقيم!</p>';}c.innerHTML=h;}).catch(function(){c.innerHTML='<p class="text-gray-400 text-center py-4">فشل تحميل التقييمات</p>';});})();` }} />
        </section>
      </main>

      <footer className="bg-gray-900 text-gray-400 py-8 mt-16 text-center text-sm">
        <p>&copy; {new Date().getFullYear()} سوق الزعيم. كل الحقوق محفوظة.</p>
      </footer>
    </div>
  );
}
