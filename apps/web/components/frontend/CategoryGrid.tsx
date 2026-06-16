"use client";
import Link from "next/link";
import Image from "next/image";

interface Category {
  id: number;
  name: string;
  slug: string;
  imageUrl?: string | null;
  products: Array<{ id: number }>;
}

export default function CategoryGrid({ categories }: { categories: Category[] }) {
  if (categories.length === 0) {
    return (
      <div className="text-center py-12 text-on-surface-variant">
        لا توجد أقسام حالياً
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
      {categories.map((category) => (
        <Link
          key={category.id}
          href={`/categories/${category.slug}`}
          className="flex flex-col items-center p-4 rounded-xl border border-outline-variant hover:bg-primary-container/10 hover:border-primary transition-all text-center"
        >
          {category.imageUrl && (
            <div className="w-16 h-16 mb-2 relative">
              <Image
                src={category.imageUrl}
                alt={category.name}
                fill
                className="object-cover rounded-lg"
              />
            </div>
          )}
          <span className="font-medium text-sm text-on-surface">
            {category.name}
          </span>
          <span className="text-xs text-on-surface-variant mt-1">
            {category.products.length} منتجات
          </span>
        </Link>
      ))}
    </div>
  );
}