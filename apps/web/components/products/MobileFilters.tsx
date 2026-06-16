"use client";

import { useState } from "react";
import Link from "next/link";
import { XIcon, FilterIcon } from "@/components/ui/icons";

interface Category {
  id: number; name: string; slug: string;
}

function buildUrl(overrides: Record<string, string | undefined>) {
  const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
  for (const [key, val] of Object.entries(overrides)) {
    if (val === undefined) params.delete(key);
    else params.set(key, val);
  }
  const qs = params.toString();
  return `/products${qs ? `?${qs}` : ""}`;
}

interface MobileFiltersProps {
  categories: Category[];
  categorySlug: string;
  search: string;
  minPrice: string;
  maxPrice: string;
  inStock: boolean;
}

export default function MobileFilters({ categories, categorySlug, search, minPrice, maxPrice, inStock }: MobileFiltersProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button onClick={() => setOpen(true)} className="sm:hidden flex items-center gap-1 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-700 hover:bg-gray-50">
        <FilterIcon size={16} />
        تصفية
      </button>

      {open && (
        <div className="fixed inset-0 z-50 sm:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setOpen(false)} />
          <div className="absolute top-0 right-0 h-full w-72 max-w-[85vw] bg-white shadow-2xl overflow-y-auto" dir="rtl">
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <h2 className="font-bold text-gray-800">التصفية</h2>
              <button onClick={() => setOpen(false)} className="p-1 rounded-lg hover:bg-gray-100" aria-label="إغلاق">
                <XIcon size={20} />
              </button>
            </div>

            <div className="p-4 space-y-6">
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">الأقسام</h3>
                <div className="flex flex-wrap gap-2">
                  <Link href={buildUrl({ category: undefined, page: undefined })} onClick={() => setOpen(false)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${!categorySlug ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-600"}`}>الكل</Link>
                  {categories.map((cat) => (
                    <Link key={cat.id} href={buildUrl({ category: cat.slug, page: undefined })} onClick={() => setOpen(false)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${categorySlug === cat.slug ? "bg-emerald-600 text-white" : "bg-gray-100 text-gray-600"}`}>{cat.name}</Link>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">السعر</h3>
                <form action={buildUrl({ minPrice: undefined, maxPrice: undefined, page: undefined })} method="GET" className="flex items-center gap-2">
                  <input type="number" name="minPrice" defaultValue={minPrice || ""} placeholder="من" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" min="0" />
                  <span className="text-gray-400">—</span>
                  <input type="number" name="maxPrice" defaultValue={maxPrice || ""} placeholder="إلى" className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm" min="0" />
                  <button type="submit" onClick={() => setOpen(false)} className="px-3 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium">تطبيق</button>
                </form>
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">التوفر</h3>
                <Link href={buildUrl({ inStock: inStock ? undefined : "true", page: undefined })} onClick={() => setOpen(false)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm ${inStock ? "bg-emerald-50 text-emerald-700 font-medium" : "bg-gray-50 text-gray-600"}`}>
                  <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${inStock ? "border-emerald-600 bg-emerald-600" : "border-gray-300"}`}>
                    {inStock && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                  </div>
                   المتوفر فقط
                </Link>
              </div>

              {(minPrice || maxPrice || inStock || categorySlug || search) && (
                <Link href="/products" onClick={() => setOpen(false)} className="block text-center text-sm text-emerald-600 font-semibold py-2 border-t border-gray-100 pt-4">
                  مسح الكل
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
