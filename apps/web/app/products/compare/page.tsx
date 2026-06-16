import { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "مقارنة المنتجات",
  description: "قارن بين المنتجات في سوق الزعيم من حيث السعر والتقييم والمواصفات لاختيار الأفضل لك.",
  openGraph: {
    title: "مقارنة المنتجات - سوق الزعيم",
    description: "قارن بين المنتجات في سوق الزعيم من حيث السعر والتقييم والمواصفات لاختيار الأفضل لك.",
    locale: "ar_EG",
    siteName: "سوق الزعيم",
  },
  twitter: {
    card: "summary_large_image",
    title: "مقارنة المنتجات - سوق الزعيم",
    description: "قارن بين المنتجات في سوق الزعيم من حيث السعر والتقييم والمواصفات.",
  },
};

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const params = await searchParams;
  const ids = params.ids ? params.ids.split(",").map(Number).filter((n) => !isNaN(n) && n > 0) : [];
  const maxCompare = 4;

  const products = ids.length > 0
    ? await prisma.product.findMany({
        where: { id: { in: ids.slice(0, maxCompare) }, isActive: true },
        select: {
          id: true, name: true, slug: true, price: true, wholesalePrice: true,
          discountedPrice: true, imageUrl: true, stock: true, description: true,
          shortDescription: true, sku: true, barcode: true, unit: true, weight: true,
          category: { select: { name: true } },
          reviews: { select: { rating: true } },
        },
      })
    : [];

  const avgRating = (product: typeof products[0]) => {
    if (!product.reviews?.length) return 0;
    return Math.round(product.reviews.reduce((a, r) => a + r.rating, 0) / product.reviews.length * 10) / 10;
  };

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex items-center gap-3 mb-6">
          <Link href="/products" className="text-sm text-gray-400 hover:text-emerald-600">المنتجات</Link>
          <span className="text-gray-300">/</span>
          <h1 className="text-2xl font-bold text-gray-900">مقارنة المنتجات</h1>
        </div>

        {products.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-emerald-400">
                <rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" />
              </svg>
            </div>
            <h2 className="text-xl font-bold text-gray-700 mb-2">لا توجد منتجات للمقارنة</h2>
            <p className="text-gray-400 mb-6 max-w-md mx-auto">اختر منتجين أو أكثر من المتجر وأضفهم للمقارنة لترى الفروق بينهم</p>
            <Link href="/products" className="px-6 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-colors">
              تصفح المنتجات
            </Link>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <tbody>
                {[
                  {
                    label: "الصورة",
                    render: (p: typeof products[0]) => (
                      p.imageUrl
                        ? <img src={p.imageUrl} alt={p.name} className="w-32 h-32 object-contain mx-auto" loading="lazy" />
                        : <div className="w-32 h-32 bg-gray-50 rounded-xl flex items-center justify-center mx-auto"><span className="text-3xl">📦</span></div>
                    ),
                  },
                  {
                    label: "السعر",
                    render: (p: typeof products[0]) => (
                      <div>
                        <span className="text-lg font-bold text-emerald-600">
                          {(p.discountedPrice ?? p.price).toLocaleString("ar-EG")} ج.م
                        </span>
                        {p.discountedPrice && (
                          <span className="block text-xs text-gray-400 line-through">{p.price.toLocaleString("ar-EG")} ج.م</span>
                        )}
                      </div>
                    ),
                  },
                  {
                    label: "التقييم",
                    render: (p: typeof products[0]) => (
                      <div>
                        <span className="text-amber-500 font-bold">{avgRating(p)}</span>
                        <span className="text-gray-400 mr-1">/ 5</span>
                        <span className="block text-xs text-gray-400">({p.reviews?.length || 0} تقييم)</span>
                      </div>
                    ),
                  },
                  { label: "التصنيف", render: (p: typeof products[0]) => <span className="text-gray-600">{p.category?.name || "-"}</span> },
                  { label: "المخزون", render: (p: typeof products[0]) => (
                    <span className={`font-medium ${p.stock > 0 ? "text-emerald-600" : "text-red-500"}`}>
                      {p.stock > 0 ? `${p.stock} قطعة` : "غير متوفر"}
                    </span>
                  )},
                  { label: "كود المنتج", render: (p: typeof products[0]) => <span className="text-gray-500" dir="ltr">{p.sku || "-"}</span> },
                  { label: "الباركود", render: (p: typeof products[0]) => <span className="text-gray-500" dir="ltr">{p.barcode || "-"}</span> },
                  { label: "الوحدة", render: (p: typeof products[0]) => {
                    const unitMap: Record<string, string> = { kg: "كجم", piece: "قطعة", liter: "لتر" };
                    return <span className="text-gray-600">{p.unit ? (unitMap[p.unit] || p.unit) : "-"}</span>;
                  }},
                  { label: "الوزن", render: (p: typeof products[0]) => (
                    <span className="text-gray-600">{p.weight ? `${(p.weight / 1000).toFixed(2)} كجم` : "-"}</span>
                  )},
                  { label: "الوصف", render: (p: typeof products[0]) => (
                    <p className="text-gray-500 leading-relaxed line-clamp-4 max-w-xs">{p.shortDescription || "لا يوجد وصف"}</p>
                  )},
                  {
                    label: "",
                    render: (p: typeof products[0]) => (
                      <Link href={`/products/${p.slug || p.id}`}
                        className="inline-flex px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-colors whitespace-nowrap">
                        عرض المنتج
                      </Link>
                    ),
                  },
                ].map((row) => (
                  <tr key={row.label || "action"} className="border-b border-gray-100 last:border-b-0">
                    <td className="px-4 py-3 font-medium text-gray-600 bg-gray-50 whitespace-nowrap w-32">{row.label}</td>
                    {products.map((p) => (
                      <td key={p.id} className="px-4 py-3 text-center min-w-[180px] align-middle">
                        {row.render(p)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {products.length > 1 && (
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-400">
              يمكنك مقارنة حتى {maxCompare} منتجات. أضف منتجات من المتجر وارجع لهذه الصفحة.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
