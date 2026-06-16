import { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { prisma } from "@/lib/prisma";
import ProductSort from "@/components/products/ProductSort";
import SearchTracker from "@/components/shared/SearchTracker";
import MobileFilters from "@/components/products/MobileFilters";
import ProductCardWithWishlist from "@/components/products/ProductCardWithWishlist";
import { searchProducts } from "@/lib/search";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "المنتجات",
  description: "تصفح كل منتجاتنا الطازجة ومواد البقالة والجملة في سوق الزعيم. عروض يومية وتوصيل سريع لباب المنزل.",
  keywords: ["منتجات", "تسوق اونلاين", "بقالة", "مواد غذائية", "سوق الزعيم", "دمياط الجديدة"],
  openGraph: { title: "المنتجات - سوق الزعيم", description: "تصفح كل منتجاتنا الطازجة ومواد البقالة والجملة في سوق الزعيم.", type: "website", locale: "ar_EG", siteName: "سوق الزعيم", images: [{ url: "/og-image.svg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title: "المنتجات - سوق الزعيم", description: "تصفح كل منتجاتنا الطازجة ومواد البقالة والجملة." },
  alternates: { canonical: "/products" },
};

const PAGE_SIZE = 20;

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | undefined }> }) {
  const params = await searchParams;
  const search = params.search || "";
  const categorySlug = params.category || "";
  const sort = params.sort || "newest";
  const page = Math.max(1, parseInt(params.page || "1", 10));
  const minPrice = params.minPrice ? parseFloat(params.minPrice) : undefined;
  const maxPrice = params.maxPrice ? parseFloat(params.maxPrice) : undefined;
  const inStock = params.inStock === "true";

  const category = categorySlug ? await prisma.category.findUnique({ where: { slug: categorySlug }, select: { id: true, name: true } }) : null;

  let products: any[];
  let totalCount: number;

  // Use full-text search when query is >= 2 chars
  if (search && search.length >= 2) {
    const searchResult = await searchProducts(search, {
      limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE,
      categoryId: category?.id,
      minPrice, maxPrice, inStock,
    });
    products = searchResult.results;
    totalCount = searchResult.total;
  } else {
    const where: Record<string, unknown> = { isActive: true };
    if (category) { where.categoryId = category.id; }
    if (inStock) { where.stock = { gt: 0 }; }
    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter: Record<string, unknown> = {};
      if (minPrice !== undefined) priceFilter.gte = minPrice;
      if (maxPrice !== undefined) priceFilter.lte = maxPrice;
      where.price = priceFilter;
    }

    const orderBy: Record<string, string> = sort === "price_asc" ? { price: "asc" } : sort === "price_desc" ? { price: "desc" } : { createdAt: "desc" };

    const results = await prisma.product.findMany({
      where: where as never, select: { id: true, name: true, slug: true, price: true, wholesalePrice: true, imageUrl: true, shortDescription: true, stock: true, isFeatured: true, category: { select: { name: true, slug: true } } },
      orderBy, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE,
    });
    products = results;
    totalCount = await prisma.product.count({ where: where as never });
  }

  const categories = await prisma.category.findMany({ where: { isActive: true }, select: { id: true, name: true, slug: true }, orderBy: { sortOrder: "asc" } });

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  function pageUrl(p: number) {
    const q = new URLSearchParams();
    if (search) q.set("search", search);
    if (categorySlug) q.set("category", categorySlug);
    if (sort !== "newest") q.set("sort", sort);
    if (minPrice) q.set("minPrice", String(minPrice));
    if (maxPrice) q.set("maxPrice", String(maxPrice));
    if (inStock) q.set("inStock", "true");
    if (p > 1) q.set("page", String(p));
    const qs = q.toString();
    return `/products${qs ? `?${qs}` : ""}`;
  }

  function makeFormUrl(overrides: Record<string, string | undefined>) {
    const q = new URLSearchParams();
    const all = { search, category: categorySlug, sort, minPrice: minPrice ? String(minPrice) : "", maxPrice: maxPrice ? String(maxPrice) : "", inStock: inStock ? "true" : "", ...overrides };
    for (const [k, v] of Object.entries(all)) { if (v) q.set(k, v); }
    return `/products${q.toString() ? `?${q.toString()}` : ""}`;
  }

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: baseUrl },
      { "@type": "ListItem", position: 2, name: category?.name || "المنتجات", item: `${baseUrl}/products${categorySlug ? `?category=${categorySlug}` : ""}` },
    ],
  };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <Script id="products-breadcrumb" type="application/ld+json" strategy="beforeInteractive"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <header className="bg-white border-b border-gray-200 py-4 px-4 sm:px-6 sticky top-0 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center gap-4">
          <Link href="/" className="text-lg font-bold text-emerald-700 shrink-0">سوق الزعيم</Link>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {search && <SearchTracker query={search} count={totalCount} />}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-gray-900">{category ? category.name : "كل المنتجات"} {search ? `- "${search}"` : ""}</h1>
          <span className="text-sm text-gray-400">{totalCount} منتج</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <form action={makeFormUrl({ search: undefined })} method="GET" className="flex-1 relative" role="search" aria-label="بحث عن منتجات">
            <label htmlFor="product-search" className="sr-only">ابحث عن منتجات</label>
            <input id="product-search" type="search" name="search" defaultValue={search} placeholder="ابحث عن منتجات..." className="w-full px-4 py-3 pr-10 border border-gray-300 rounded-xl bg-white" />
            <button type="submit" className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-label="بحث">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>
            </button>
            {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
            {minPrice && <input type="hidden" name="minPrice" value={String(minPrice)} />}
            {maxPrice && <input type="hidden" name="maxPrice" value={String(maxPrice)} />}
            {inStock && <input type="hidden" name="inStock" value="true" />}
          </form>
            <div className="flex gap-2 items-start">
              <MobileFilters categories={categories} categorySlug={categorySlug} search={search} minPrice={minPrice ? String(minPrice) : ""} maxPrice={maxPrice ? String(maxPrice) : ""} inStock={inStock} />
              <ProductSort currentSort={sort} />
            </div>
        </div>

          <div className="flex flex-wrap items-center gap-3 mb-6" role="tablist" aria-label="تصفية حسب القسم">
          <div className="flex flex-wrap gap-2">
            <Link role="tab" aria-selected={!categorySlug} href={makeFormUrl({ category: undefined, page: undefined })} className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${!categorySlug ? "bg-emerald-600 text-white" : "bg-white border border-gray-200 text-gray-700 hover:border-emerald-300 hover:text-emerald-600"}`}>الكل</Link>
            {categories.map((cat) => {
              const isActive = categorySlug === cat.slug;
              return <Link key={cat.id} role="tab" aria-selected={isActive} href={makeFormUrl({ category: cat.slug, page: undefined })} className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${isActive ? "bg-emerald-600 text-white" : "bg-white border border-gray-200 text-gray-700 hover:border-emerald-300 hover:text-emerald-600"}`}>{cat.name}</Link>;
            })}
          </div>

          <div className="flex items-center gap-3 mr-auto">
            <form action={makeFormUrl({ minPrice: undefined, maxPrice: undefined, page: undefined })} method="GET" className="flex items-center gap-2">
              <span className="sr-only">تصفية حسب السعر</span>
              <label htmlFor="minPrice" className="text-xs text-gray-500">من</label>
              <input id="minPrice" type="number" name="minPrice" defaultValue={minPrice || ""} placeholder="من" className="w-20 px-2 py-1.5 border border-gray-300 rounded-lg text-xs" min="0" />
              <span className="text-xs text-gray-400" aria-hidden="true">—</span>
              <label htmlFor="maxPrice" className="sr-only">إلى</label>
              <input id="maxPrice" type="number" name="maxPrice" defaultValue={maxPrice || ""} placeholder="إلى" className="w-20 px-2 py-1.5 border border-gray-300 rounded-lg text-xs" min="0" />
              <button type="submit" className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-medium hover:bg-emerald-700 transition-colors">تصفية</button>
              {categorySlug && <input type="hidden" name="category" value={categorySlug} />}
              {search && <input type="hidden" name="search" value={search} />}
              {inStock && <input type="hidden" name="inStock" value="true" />}
            </form>

            <Link href={makeFormUrl({ inStock: inStock ? undefined : "true", page: undefined })} className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${inStock ? "bg-emerald-100 text-emerald-800 border border-emerald-300" : "bg-white border border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
              متوفر فقط
            </Link>
          </div>
        </div>

        {(minPrice || maxPrice || inStock) && (
          <div className="flex flex-wrap items-center gap-2 mb-4 text-xs text-gray-500">
            <span>التصفية النشطة:</span>
            {minPrice && <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-full">من {minPrice} ج.م</span>}
            {maxPrice && <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-full">إلى {maxPrice} ج.م</span>}
            {inStock && <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 rounded-full">متوفر فقط</span>}
            <Link href="/products" className="text-emerald-600 hover:underline font-semibold">مسح الكل</Link>
          </div>
        )}

        {products.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-100 flex items-center justify-center">
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-400"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.5" y2="16.5"/></svg>
            </div>
            <p className="text-gray-500 text-lg mb-2">لا توجد منتجات تطابق بحثك</p>
            <p className="text-gray-400 text-sm mb-6">حاول استخدام كلمات بحث مختلفة أو قلل من التصفية</p>
            <div className="flex flex-wrap justify-center gap-2 mb-6">
              {!search && categorySlug && <Link href="/products" className="px-4 py-2 bg-gray-100 rounded-full text-sm text-gray-600 hover:bg-gray-200">كل المنتجات</Link>}
              {inStock && <Link href="/products" className="px-4 py-2 bg-gray-100 rounded-full text-sm text-gray-600 hover:bg-gray-200">عرض الكل</Link>}
            </div>
            <Link href="/products" className="inline-flex items-center gap-2 text-emerald-600 font-semibold hover:underline">
              مسح جميع التصفية
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
              {products.map((product) => (
                <ProductCardWithWishlist key={product.id} id={product.id} name={product.name} slug={product.slug} price={product.price} wholesalePrice={product.wholesalePrice} discountedPrice={null} imageUrl={product.imageUrl} stock={product.stock} isFeatured={product.isFeatured} shortDescription={product.shortDescription} categoryName={product.category?.name} />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-10" dir="ltr">
                {page > 1 && (
                  <Link href={pageUrl(page - 1)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                    السابق
                  </Link>
                )}
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 2)
                  .map((p, idx, arr) => (
                    <span key={p}>
                      {idx > 0 && arr[idx - 1] !== p - 1 && <span className="px-2 text-gray-400" aria-hidden="true">...</span>}
                      {p === page ? (
                        <span className="w-10 h-10 flex items-center justify-center bg-emerald-600 text-white rounded-lg text-sm font-bold">{p}</span>
                      ) : (
                        <Link href={pageUrl(p)} className="w-10 h-10 flex items-center justify-center border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">{p}</Link>
                      )}
                    </span>
                  ))}
                {page < totalPages && (
                  <Link href={pageUrl(page + 1)} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-700 hover:bg-gray-50 transition-colors">
                    التالي
                  </Link>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
