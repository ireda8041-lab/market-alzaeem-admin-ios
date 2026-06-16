"use client";
import Link from "next/link";
import Image from "next/image";

interface Product {
  id: number;
  name: string;
  slug: string;
  price: number;
  wholesalePrice?: number | null;
  imageUrl?: string | null;
  images: Array<{ url: string }>;
  category: { name: string };
}

export default function FeaturedProductsSlider({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <div className="text-center py-12 text-on-surface-variant">
        لا توجد منتجات مميزة حالياً
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {products.map((product) => {
        const imgUrl = product.imageUrl || product.images[0]?.url || "/placeholder-product.jpg";
        return (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="group rounded-xl border border-outline-variant overflow-hidden hover:shadow-md transition-shadow"
          >
            <div className="aspect-square bg-surface-container-low relative">
              <Image
                src={imgUrl}
                alt={product.name}
                fill
                className="object-cover group-hover:scale-105 transition-transform"
              />
            </div>
            <div className="p-3">
              <h3 className="font-medium text-sm text-on-surface line-clamp-2 mb-1">
                {product.name}
              </h3>
              <div className="flex items-center justify-between">
                <span className="text-primary font-bold">
                  {product.price.toLocaleString("ar-EG")} ج.م
                </span>
                <span className="text-xs text-on-surface-variant">
                  {product.category.name}
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}