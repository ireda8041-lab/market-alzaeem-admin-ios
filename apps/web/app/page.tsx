"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { OrganizationSchema, WebSiteSchema, LocalBusinessSchema } from "@/components/shared/structured-data";
import { ShoppingCartIcon, MessageCircleIcon, BoxIcon, StarIcon, SearchIcon, TruckIcon, CheckShieldIcon, ClockIcon, PhoneIcon, HeartIcon, XIcon } from "@/components/ui/icons";
import ProductPrice from "@/components/shared/ProductPrice";
import AddToCartButton from "@/components/shared/AddToCartButton";
import NewsletterForm from "@/components/shared/NewsletterForm";
import { analytics } from "@/lib/analytics";

const DEFAULTS = {
  companyName: "سوق الزعيم",
  companyPhone: "+20 123 456 789",
  whatsappNumber: "20123456789",
};

interface Product {
  id: number; name: string; slug: string; price: number; wholesalePrice: number | null;
  discountedPrice: number | null; imageUrl: string | null; stock: number;
  isFeatured: boolean; shortDescription: string | null; sku?: string;
  category: { id: number; name: string; slug: string } | null;
  _count?: { reviews: number };
  reviews?: { rating: number }[];
}

interface Category {
  id: number; name: string; slug: string; imageUrl?: string | null;
  description?: string | null; _count?: { products: number };
}

function StarRating({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5" dir="ltr">
      {[1, 2, 3, 4, 5].map((s) => (
        <StarIcon key={s} size={size} className={s <= rating ? "text-amber-400 fill-amber-400" : "text-gray-200"} />
      ))}
    </div>
  );
}

function CountdownTimer({ endTime }: { endTime: number }) {
  const [remaining, setRemaining] = useState("");
  useEffect(() => {
    function tick() {
      const diff = endTime - Date.now();
      if (diff <= 0) { setRemaining("انتهى"); return; }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setRemaining(`${h.toString().padStart(2, "0")}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`);
    }
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [endTime]);
  return (
    <span className="text-[10px] font-mono text-red-500 bg-red-50 px-1.5 py-0.5 rounded" dir="ltr">{remaining}</span>
  );
}

function QuickViewModal({ product, onClose }: { product: Product; onClose: () => void }) {
  const effectivePrice = product.discountedPrice ?? product.price;
  const hasDiscount = product.discountedPrice != null && product.discountedPrice < product.price;
  const avgRating = product.reviews?.length ? Math.round(product.reviews.reduce((a, r) => a + r.rating, 0) / product.reviews.length) : 0;
  const reviewCount = product._count?.reviews ?? 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="relative">
          <button onClick={onClose} className="absolute top-3 left-3 z-10 w-8 h-8 bg-white/90 rounded-full flex items-center justify-center shadow hover:bg-white"><XIcon size={18} className="text-gray-600" /></button>
          <div className="aspect-square bg-gray-50 flex items-center justify-center p-6">
            {product.imageUrl ? (
              <Image src={product.imageUrl} alt={product.name} width={300} height={300} className="w-full h-full object-contain" />
            ) : (
              <BoxIcon size={80} className="text-gray-300" />
            )}
            {hasDiscount && (
              <span className="absolute top-4 right-4 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                -{Math.round((1 - effectivePrice / product.price) * 100)}%
              </span>
            )}
          </div>
        </div>
        <div className="p-5 space-y-3">
          {product.category && <p className="text-xs text-gray-400">{product.category.name}</p>}
          <h3 className="text-lg font-bold text-gray-900">{product.name}</h3>
          {product.shortDescription && <p className="text-sm text-gray-500 leading-relaxed">{product.shortDescription}</p>}
          <div className="flex items-center gap-2">
            <StarRating rating={avgRating} size={16} />
            {reviewCount > 0 && <span className="text-xs text-gray-400">({reviewCount} تقييم)</span>}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600">{effectivePrice.toLocaleString("ar-EG")} ج.م</span>
            {hasDiscount && <span className="text-sm text-gray-400 line-through">{product.price.toLocaleString("ar-EG")} ج.م</span>}
          </div>
          <ProductPrice price={product.price} wholesalePrice={product.wholesalePrice} showBadge={true} size="sm" />
          <div className="flex items-center gap-2 text-sm">
            {product.stock > 0 ? (
              <span className="text-emerald-600 font-medium">متوفر - {product.stock} قطعة</span>
            ) : (
              <span className="text-red-500 font-medium">غير متوفر</span>
            )}
          </div>
          <div className="flex gap-3 pt-2">
            {product.stock > 0 && (
              <AddToCartButton productId={product.id} name={product.name} price={product.price} imageUrl={product.imageUrl} slug={product.slug || String(product.id)} className="flex-1 px-5 py-3 bg-emerald-600 text-white rounded-xl font-semibold hover:bg-emerald-700 transition-colors text-sm" />
            )}
            <Link href={`/products/${product.slug || product.id}`} onClick={onClose} className="flex-1 px-5 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold hover:bg-gray-200 transition-colors text-sm text-center">
              عرض التفاصيل
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function ProductCard({ product, onWishlistToggle, isWishlisted, onQuickView }: { product: Product; onWishlistToggle?: (id: number) => void; isWishlisted?: boolean; onQuickView?: (p: Product) => void }) {
  const effectivePrice = product.discountedPrice ?? product.price;
  const hasDiscount = product.discountedPrice != null && product.discountedPrice < product.price;
  const avgRating = product.reviews?.length ? Math.round(product.reviews.reduce((a, r) => a + r.rating, 0) / product.reviews.length) : 0;
  const reviewCount = product._count?.reviews ?? 0;
  const discountEndTime = hasDiscount ? Date.now() + 86400000 + Math.random() * 43200000 : 0;

  return (
    <div className="product-card group flex-shrink-0 w-[160px] sm:w-[200px] bg-white rounded-xl border border-gray-100 overflow-hidden cursor-pointer" onClick={() => onQuickView?.(product)}>
      <div className="relative aspect-square bg-gray-50 flex items-center justify-center overflow-hidden">
        {product.imageUrl ? (
          <Image src={product.imageUrl} alt={product.name} width={200} height={200} className="w-full h-full object-contain p-3 group-hover:scale-105 transition-transform duration-300" />
        ) : (
          <BoxIcon size={48} className="text-gray-300" />
        )}
        {hasDiscount && (
          <div className="absolute top-2 right-2 flex flex-col items-end gap-1">
            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
              -{Math.round((1 - effectivePrice / product.price) * 100)}%
            </span>
            <CountdownTimer endTime={discountEndTime} />
          </div>
        )}
        {product.stock <= 0 ? (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
            <span className="bg-gray-800 text-white text-xs font-bold px-3 py-1 rounded-full">غير متوفر</span>
          </div>
        ) : product.stock <= 5 ? (
          <div className="absolute bottom-2 right-2">
            <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">مخزون محدود</span>
          </div>
        ) : null}
        {onWishlistToggle && (
          <button onClick={(e) => { e.stopPropagation(); onWishlistToggle(product.id); }}
            className={`absolute top-2 left-2 w-8 h-8 rounded-full flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 ${isWishlisted ? "bg-red-50 opacity-100" : "bg-white/80 hover:bg-white"}`}
          >
            <HeartIcon size={16} className={isWishlisted ? "text-red-500 fill-red-500" : "text-gray-400"} />
          </button>
        )}
        <Link href={`/products/compare?ids=${product.id}`} onClick={(e) => e.stopPropagation()}
          className="absolute bottom-2 left-2 w-7 h-7 bg-white/80 hover:bg-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-sm"
          aria-label="مقارنة"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-gray-500">
            <rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" />
          </svg>
        </Link>
      </div>
      <div className="p-3">
        {product.category && <p className="text-[10px] text-gray-400 mb-0.5">{product.category.name}</p>}
        <p className="text-sm font-medium text-gray-800 line-clamp-2 leading-snug min-h-[2.5em]">{product.name}</p>
        <div className="flex items-center gap-1.5 mt-1.5">
          <StarRating rating={avgRating} size={12} />
          {reviewCount > 0 && <span className="text-[10px] text-gray-400">({reviewCount})</span>}
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="text-sm font-bold text-emerald-600">{effectivePrice.toLocaleString("ar-EG")} ج.م</span>
          {hasDiscount && <span className="text-[10px] text-gray-400 line-through">{product.price.toLocaleString("ar-EG")} ج.م</span>}
        </div>
        <ProductPrice price={product.price} wholesalePrice={product.wholesalePrice} showBadge={true} size="sm" />
        {product.stock > 0 && (
          <AddToCartButton productId={product.id} name={product.name} price={product.price} imageUrl={product.imageUrl} slug={product.slug || String(product.id)} className="mt-2 w-full py-1.5 text-xs font-semibold text-emerald-600 border border-emerald-200 rounded-lg hover:bg-emerald-50 transition-colors">
            + أضف للسلة
          </AddToCartButton>
        )}
      </div>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="flex-shrink-0 w-[180px] sm:w-[200px] bg-white rounded-xl border border-gray-100 overflow-hidden animate-pulse">
      <div className="aspect-square bg-gray-100" />
      <div className="p-3 space-y-2">
        <div className="h-2 bg-gray-100 rounded w-1/3" />
        <div className="h-3 bg-gray-100 rounded w-full" />
        <div className="h-3 bg-gray-100 rounded w-2/3" />
        <div className="flex gap-1"><div className="h-2 w-2 bg-gray-100 rounded-full" /><div className="h-2 w-2 bg-gray-100 rounded-full" /><div className="h-2 w-2 bg-gray-100 rounded-full" /></div>
        <div className="h-4 bg-gray-100 rounded w-1/2" />
        <div className="h-7 bg-gray-100 rounded w-full" />
      </div>
    </div>
  );
}

function HorizontalScroll({ title, link, children, loading }: { title: string; link?: string; children: React.ReactNode; loading?: boolean }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollState = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 10);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);
  }, []);

  const scroll = (dir: "left" | "right") => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === "left" ? -el.clientWidth * 0.8 : el.clientWidth * 0.8, behavior: "smooth" });
    setTimeout(updateScrollState, 400);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateScrollState);
    updateScrollState();
    return () => el.removeEventListener("scroll", updateScrollState);
  }, [updateScrollState]);

  return (
    <section className="py-8 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">{title}</h2>
          {link && <Link href={link} className="text-sm font-semibold text-emerald-600 hover:text-emerald-700">{link.includes("category") ? "عرض الكل ←" : "تسوق الكل ←"}</Link>}
        </div>
        <div className="relative group">
          {canScrollLeft && (
            <button onClick={() => scroll("left")} className="absolute right-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full shadow-md flex items-center justify-center hover:bg-white hover:shadow-lg transition-all opacity-0 group-hover:opacity-100 -mr-4">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-600"><polyline points="9 18 15 12 9 6" /></svg>
            </button>
          )}
          {canScrollRight && (
            <button onClick={() => scroll("right")} className="absolute left-0 top-1/2 -translate-y-1/2 z-10 w-10 h-10 bg-white/90 backdrop-blur-sm rounded-full shadow-md flex items-center justify-center hover:bg-white hover:shadow-lg transition-all opacity-0 group-hover:opacity-100 -ml-4">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-gray-600"><polyline points="15 18 9 12 15 6" /></svg>
            </button>
          )}
          <div ref={scrollRef} className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-hide pb-2 scroll-smooth" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
            {loading ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />) : children}
          </div>
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoryProducts, setCategoryProducts] = useState<Record<number, Product[]>>({});
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [cartCount, setCartCount] = useState(0);
  const [heroSlide, setHeroSlide] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Product[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchLoading, setSearchLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [megaOpen, setMegaOpen] = useState(false);
  const [recentlyViewed, setRecentlyViewed] = useState<Product[]>([]);
  const [wishlisted, setWishlisted] = useState<Set<number>>(new Set());
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const heroBanners = [
    { title: "تسوق منتجات طازجة", subtitle: "أفضل الأسعار وأعلى جودة", color: "from-emerald-500 to-teal-600" },
    { title: "عروض الجملة", subtitle: "أسعار خاصة لتجار التجزئة والمطاعم", color: "from-purple-500 to-indigo-600" },
    { title: "توصيل مجاني", subtitle: "للطلبات فوق 200 ج.م", color: "from-orange-500 to-red-500" },
  ];

  useEffect(() => {
    const timer = setInterval(() => setHeroSlide((s) => (s + 1) % heroBanners.length), 5000);
    return () => clearInterval(timer);
  }, [heroBanners.length]);

  useEffect(() => {
    async function fetchData() {
      try {
        const safeFetch = async (url: string) => { try { const r = await fetch(url); if (!r.ok) return null; return await r.json(); } catch { return null; } };
        const [catRes, featRes, newRes, cartRes] = await Promise.all([
          safeFetch("/api/categories"),
          safeFetch("/api/products?featured=true&limit=20&sort=createdAt&order=desc"),
          safeFetch("/api/products?limit=20&sort=createdAt&order=desc"),
          safeFetch("/api/cart"),
        ]);

        if (catRes?.success) setCategories((catRes.data?.categories || []).slice(0, 12));
        if (featRes?.success) setProducts(featRes.data?.products || []);
        if (newRes?.success) setNewArrivals(newRes.data?.products || []);
        if (cartRes?.success) setCartCount(cartRes.data?.itemCount || 0);

        const cats = (catRes?.success ? (catRes.data?.categories || []) : []).slice(0, 4);
        const catProds: Record<number, Product[]> = {};
        await Promise.all(
          cats.map(async (cat: Category) => {
            const data = await safeFetch(`/api/products?categoryId=${cat.id}&limit=10`);
            if (data?.success) catProds[cat.id] = data.data?.products || [];
          })
        );
        setCategoryProducts(catProds);

        const stored = typeof window !== "undefined" ? localStorage.getItem("recently_viewed") : null;
        if (stored) {
          try {
            const ids = JSON.parse(stored) as number[];
            const recentData = await safeFetch("/api/products?limit=10");
            if (recentData?.success) {
              const allProds: Product[] = recentData.data?.products || [];
              setRecentlyViewed(allProds.filter((p) => ids.includes(p.id)).slice(0, 8));
            }
          } catch { /* ignore */ }
        }
      } catch (e) {
        console.error("Homepage fetch error:", e);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    if (searchQuery.trim().length < 2) { setSearchResults([]); setSearchOpen(false); return; }
    searchTimer.current = setTimeout(async () => {
      setSearchLoading(true);
      try {
        const res = await fetch(`/api/products/suggest?q=${encodeURIComponent(searchQuery)}&limit=8`);
        const data = await res.json();
        if (data?.success) { setSearchResults(data.data?.suggestions || []); setSearchOpen(true); analytics.search(searchQuery, data.data?.suggestions?.length || 0); }
      } catch { /* ignore */ }
      finally { setSearchLoading(false); }
    }, 300);
    return () => { if (searchTimer.current) clearTimeout(searchTimer.current); };
  }, [searchQuery]);

  const trackRecentlyViewed = useCallback((product: Product) => {
    try {
      const stored = localStorage.getItem("recently_viewed");
      let ids: number[] = stored ? JSON.parse(stored) : [];
      ids = [product.id, ...ids.filter((id) => id !== product.id)].slice(0, 20);
      localStorage.setItem("recently_viewed", JSON.stringify(ids));
    } catch { /* ignore */ }
  }, []);

  const handleWishlistToggle = useCallback(async (productId: number) => {
    if (wishlisted.has(productId)) {
      setWishlisted((prev) => { const next = new Set(prev); next.delete(productId); return next; });
      try { await fetch("/api/wishlist", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) }); } catch { /* ignore */ }
    } else {
      setWishlisted((prev) => new Set(prev).add(productId));
      try { await fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId }) }); analytics.addToWishlist(String(productId)); } catch { /* ignore */ }
    }
  }, [wishlisted]);

  if (loading) {
    return (
      <div className="min-h-screen bg-white" dir="rtl">
        <header className="h-14 sm:h-16 bg-white border-b border-gray-100 flex items-center px-4 sm:px-6">
          <div className="max-w-7xl mx-auto w-full flex items-center gap-3">
            <div className="h-6 w-24 bg-gray-100 rounded animate-pulse" />
            <div className="hidden sm:flex flex-1 max-w-xl mx-auto h-10 bg-gray-100 rounded-xl animate-pulse" />
            <div className="flex gap-2 mr-auto"><div className="w-8 h-8 bg-gray-100 rounded-lg animate-pulse" /><div className="w-12 h-8 bg-gray-100 rounded-lg animate-pulse" /></div>
          </div>
        </header>
        <div className="h-64 bg-gray-50 animate-pulse" />
        {Array.from({ length: 4 }).map((_, i) => (
          <section key={i} className="py-8 px-4 sm:px-6">
            <div className="max-w-7xl mx-auto">
              <div className="h-6 w-40 bg-gray-100 rounded animate-pulse mb-5" />
              <div className="flex gap-3 sm:gap-4">
                {Array.from({ length: 6 }).map((_, j) => <SkeletonCard key={j} />)}
              </div>
            </div>
          </section>
        ))}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50" dir="rtl">
      <OrganizationSchema />
      <WebSiteSchema />
      <LocalBusinessSchema />

      {quickViewProduct && <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />}

      <header className="sticky top-0 left-0 right-0 bg-white border-b border-gray-100 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="h-14 sm:h-16 flex items-center gap-3">
            <button onClick={() => setMenuOpen(!menuOpen)} className="lg:hidden p-2 hover:bg-gray-100 rounded-lg" aria-label="القائمة">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="4" y1="6" x2="20" y2="6" /><line x1="4" y1="12" x2="20" y2="12" /><line x1="4" y1="18" x2="20" y2="18" /></svg>
            </button>
            <Link href="/" className="text-lg sm:text-xl font-extrabold text-emerald-700 shrink-0">{DEFAULTS.companyName}</Link>
            <div ref={searchRef} className="hidden sm:flex flex-1 max-w-xl mx-auto relative">
              <input
                type="text" placeholder="ابحث عن منتج..." value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                className="w-full h-10 px-4 pr-10 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-400 focus:bg-white focus:ring-2 focus:ring-emerald-100 transition-all"
              />
              {searchLoading ? (
                <div className="absolute left-3 top-1/2 -translate-y-1/2"><div className="w-4 h-4 border-2 border-emerald-200 border-t-emerald-600 rounded-full animate-spin" /></div>
              ) : (
                <SearchIcon size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              )}
              {searchOpen && searchResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl max-h-80 overflow-y-auto z-50">
                  {searchResults.map((p) => (
                    <Link key={p.id} href={`/products/${p.slug || p.id}`} onClick={() => { trackRecentlyViewed(p); setSearchOpen(false); }} className="flex items-center gap-3 px-4 py-2.5 hover:bg-gray-50 transition-colors">
                      <div className="w-10 h-10 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0">
                        {p.imageUrl ? <Image src={p.imageUrl} alt={p.name} width={40} height={40} className="w-full h-full object-contain" /> : <BoxIcon size={20} className="text-gray-300 m-2" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-800 truncate">{p.name}</p>
                        <p className="text-xs text-emerald-600 font-semibold">{p.price.toLocaleString("ar-EG")} ج.م</p>
                      </div>
                    </Link>
                  ))}
                  <Link href={`/products?search=${encodeURIComponent(searchQuery)}`} onClick={() => setSearchOpen(false)} className="block px-4 py-2.5 text-sm text-center text-emerald-600 font-semibold border-t border-gray-100 hover:bg-gray-50">
                    عرض {searchResults.length}+ نتيجة ←
                  </Link>
                </div>
              )}
              {searchOpen && searchQuery.trim().length >= 2 && searchResults.length === 0 && !searchLoading && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-50">
                  <p className="px-4 py-3 text-sm text-gray-400 text-center">لا توجد نتائج لـ &ldquo;{searchQuery}&rdquo;</p>
                </div>
              )}
            </div>
            <button onClick={() => setMobileSearchOpen(true)} className="sm:hidden p-2 hover:bg-gray-100 rounded-lg" aria-label="بحث">
              <SearchIcon size={20} className="text-gray-600" />
            </button>
            <div className="flex items-center gap-2 mr-auto">
              <Link href="/cart" className="relative p-2 hover:bg-gray-100 rounded-lg" aria-label="عربة التسوق">
                <ShoppingCartIcon size={22} className="text-gray-600" />
                {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 bg-emerald-600 text-white text-[10px] font-bold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center">{cartCount > 99 ? "99+" : cartCount}</span>}
              </Link>
              <Link href="/login" className="hidden sm:inline px-3 py-1.5 text-sm font-medium text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">دخول</Link>
              <Link href="/register" className="hidden sm:inline px-4 py-1.5 text-sm font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors">تسجيل</Link>
            </div>
          </div>
          <div className="hidden lg:flex items-center gap-1 pb-2 -mx-1">
            <div className="relative" onMouseEnter={() => setMegaOpen(true)} onMouseLeave={() => setMegaOpen(false)}>
              <button className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${megaOpen ? "bg-emerald-100 text-emerald-700" : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"}`}>
                ⬕ الكل
              </button>
              {megaOpen && categories.length > 0 && (
                <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl z-40 p-4 min-w-[600px] max-w-4xl">
                  <div className="grid grid-cols-3 gap-4">
                    {categories.map((cat) => (
                      <Link key={cat.id} href={`/products?category=${encodeURIComponent(cat.name)}`} onClick={() => setMegaOpen(false)} className="group/cat flex items-start gap-3 p-2 rounded-lg hover:bg-emerald-50 transition-colors">
                        <div className="w-10 h-10 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0">
                          {cat.imageUrl ? <Image src={cat.imageUrl} alt={cat.name} width={40} height={40} className="w-full h-full object-contain" /> : <BoxIcon size={20} className="text-gray-300 m-2" />}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800 group-hover/cat:text-emerald-600">{cat.name}</p>
                          {cat._count && <p className="text-[10px] text-gray-400">{cat._count.products} منتج</p>}
                        </div>
                      </Link>
                    ))}
                  </div>
                  <div className="mt-3 pt-3 border-t border-gray-100 text-center">
                    <Link href="/products" onClick={() => setMegaOpen(false)} className="text-sm font-semibold text-emerald-600 hover:text-emerald-700">عرض جميع التصنيفات ({categories.length}) ←</Link>
                  </div>
                </div>
              )}
            </div>
            {categories.slice(0, 8).map((cat) => (
              <Link key={cat.id} href={`/products?category=${encodeURIComponent(cat.name)}`} className="px-3 py-1.5 text-xs font-medium text-gray-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors">{cat.name}</Link>
            ))}
            <Link href="/b2b-apply" className="px-3 py-1.5 text-xs font-medium text-purple-600 hover:bg-purple-50 rounded-lg transition-colors mr-auto">الجملة</Link>
          </div>
        </div>
        {menuOpen && (
          <div className="lg:hidden border-t border-gray-100 bg-white px-4 py-3 space-y-1 shadow-lg max-h-[70vh] overflow-y-auto">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/products?category=${encodeURIComponent(cat.name)}`} onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded-lg">{cat.name}</Link>
            ))}
            <Link href="/products" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm font-semibold text-emerald-600 hover:bg-emerald-50 rounded-lg">جميع المنتجات</Link>
            <Link href="/b2b-apply" onClick={() => setMenuOpen(false)} className="block px-3 py-2 text-sm text-purple-600 hover:bg-purple-50 rounded-lg">الجملة</Link>
          </div>
        )}
      </header>

      {mobileSearchOpen && (
        <div className="sm:hidden bg-white border-b border-gray-200 px-4 py-3 shadow-lg">
          <div className="flex gap-2">
            <input
              type="text" placeholder="ابحث عن منتج..." value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 px-4 py-2.5 text-sm bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              autoFocus
            />
            <button onClick={() => { setMobileSearchOpen(false); setSearchOpen(false); setSearchQuery(""); }}
              className="px-3 py-2.5 text-sm text-gray-500 font-medium hover:text-gray-700">إلغاء</button>
          </div>
          {searchQuery.trim().length >= 2 && (
            <div className="mt-2 max-h-60 overflow-y-auto">
              {searchLoading ? (
                <p className="text-sm text-gray-400 text-center py-4">جاري البحث...</p>
              ) : searchResults.length > 0 ? (
                searchResults.map((p) => (
                  <Link key={p.id} href={`/products/${p.slug || p.id}`} onClick={() => { trackRecentlyViewed(p); setMobileSearchOpen(false); setSearchOpen(false); }}
                    className="flex items-center gap-3 px-2 py-2.5 hover:bg-gray-50 rounded-lg transition-colors">
                    <div className="w-10 h-10 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0">
                      {p.imageUrl ? <Image src={p.imageUrl} alt={p.name} width={40} height={40} className="w-full h-full object-contain" /> : <BoxIcon size={20} className="text-gray-300 m-2" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-800 truncate">{p.name}</p>
                      <p className="text-xs text-emerald-600 font-semibold">{p.price.toLocaleString("ar-EG")} ج.م</p>
                    </div>
                  </Link>
                ))
              ) : (
                <p className="text-sm text-gray-400 text-center py-4">لا توجد نتائج لـ &ldquo;{searchQuery}&rdquo;</p>
              )}
              <Link href={`/products?search=${encodeURIComponent(searchQuery)}`} onClick={() => { setMobileSearchOpen(false); setSearchOpen(false); }}
                className="block px-2 py-2.5 text-sm text-center text-emerald-600 font-semibold border-t border-gray-100 hover:bg-gray-50 mt-2 pt-3">
                عرض جميع النتائج ←
              </Link>
            </div>
          )}
        </div>
      )}

      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 to-teal-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 md:py-20">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold leading-tight">
              {heroBanners[heroSlide].title}
            </h1>
            <p className="mt-4 text-lg sm:text-xl text-emerald-100">{heroBanners[heroSlide].subtitle}</p>
            <div className="mt-8 flex gap-3">
              <Link href="/products" className="px-6 py-3 bg-white text-emerald-700 rounded-xl font-semibold hover:bg-emerald-50 transition-all shadow-lg">تسوق الآن</Link>
              <Link href="/b2b-apply" className="px-6 py-3 bg-emerald-700 text-white rounded-xl font-semibold hover:bg-emerald-800 transition-all border border-emerald-400">جملة وتسوق</Link>
            </div>
          </div>
        </div>
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
          {heroBanners.map((_, i) => (
            <button key={i} onClick={() => setHeroSlide(i)} className={`w-2.5 h-2.5 rounded-full transition-all ${i === heroSlide ? "bg-white w-6" : "bg-white/50"}`} aria-label={`الشريحة ${i + 1}`} />
          ))}
        </div>
      </section>

      {categories.length > 0 && (
        <section className="py-6 px-4 sm:px-6 bg-white border-b border-gray-100">
          <div className="max-w-7xl mx-auto">
            <h2 className="text-lg font-bold text-gray-900 mb-4">تسوق حسب التصنيف</h2>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3">
              {categories.slice(0, 8).map((cat) => (
                <Link key={cat.id} href={`/products?category=${encodeURIComponent(cat.name)}`} className="group/cat flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-emerald-50 transition-colors">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 bg-gray-50 rounded-xl overflow-hidden flex items-center justify-center group-hover/cat:scale-105 transition-transform">
                    {cat.imageUrl ? (
                      <Image src={cat.imageUrl} alt={cat.name} width={64} height={64} className="w-full h-full object-contain p-1" />
                    ) : (
                      <BoxIcon size={28} className="text-gray-300" />
                    )}
                  </div>
                  <p className="text-[11px] font-medium text-gray-700 text-center line-clamp-2 leading-tight">{cat.name}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="py-6 px-4 sm:px-6 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-4 stagger-fade-in">
          {[
            { icon: TruckIcon, label: "توصيل سريع", desc: "في نفس اليوم" },
            { icon: CheckShieldIcon, label: "جودة مضمونة", desc: "منتجات طازجة" },
            { icon: ClockIcon, label: "خدمة 24/7", desc: "دعم مستمر" },
            { icon: PhoneIcon, label: "واتساب", desc: "تواصل فوري" },
          ].map((f) => (
            <div key={f.label} className="flex items-center gap-3 p-2 feature-icon-animate">
              <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center shrink-0"><f.icon size={20} className="text-emerald-600" /></div>
              <div><p className="text-sm font-semibold text-gray-800">{f.label}</p><p className="text-xs text-gray-400">{f.desc}</p></div>
            </div>
          ))}
        </div>
      </section>

      <HorizontalScroll title="🔥 الأكثر مبيعاً" link="/products?sort=createdAt" loading={loading}>
        {products.map((p) => <ProductCard key={p.id} product={p} onWishlistToggle={handleWishlistToggle} isWishlisted={wishlisted.has(p.id)} onQuickView={setQuickViewProduct} />)}
      </HorizontalScroll>

      {products.some((p) => p.discountedPrice) && (
        <HorizontalScroll title="💥 عروض وخصومات" link="/products">
          {products.filter((p) => p.discountedPrice).map((p) => <ProductCard key={p.id} product={p} onWishlistToggle={handleWishlistToggle} isWishlisted={wishlisted.has(p.id)} onQuickView={setQuickViewProduct} />)}
        </HorizontalScroll>
      )}

      {categories.slice(0, 4).map((cat) => {
        const catProds = categoryProducts[cat.id];
        if (!catProds?.length) return null;
        return (
          <HorizontalScroll key={cat.id} title={`📦 ${cat.name}`} link={`/products?category=${encodeURIComponent(cat.name)}`}>
            {catProds.map((p) => <ProductCard key={p.id} product={p} onWishlistToggle={handleWishlistToggle} isWishlisted={wishlisted.has(p.id)} onQuickView={setQuickViewProduct} />)}
          </HorizontalScroll>
        );
      })}

      {recentlyViewed.length > 0 && (
        <HorizontalScroll title="🕐 شوهد مؤخراً" link="/products">
          {recentlyViewed.map((p) => <ProductCard key={p.id} product={p} onWishlistToggle={handleWishlistToggle} isWishlisted={wishlisted.has(p.id)} onQuickView={setQuickViewProduct} />)}
        </HorizontalScroll>
      )}

      <section className="py-10 px-4 sm:px-6 bg-gradient-to-l from-emerald-600 to-teal-600 text-white">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-4">انضم لبرنامج الجملة</h2>
          <p className="text-emerald-100 max-w-xl mx-auto mb-6">أسعار خاصة، ائتمان حتى 30 يوم، طلبات كميات، ومدير حساب مخصص</p>
          <Link href="/b2b-apply" className="inline-flex px-6 py-3 bg-white text-emerald-700 rounded-xl font-semibold hover:bg-emerald-50 transition-all shadow-lg">سجل كتاجر جملة</Link>
        </div>
      </section>

      <HorizontalScroll title="🆕 وصل حديثاً" link="/products?sort=createdAt&order=desc" loading={loading}>
        {newArrivals.map((p) => <ProductCard key={p.id} product={p} onWishlistToggle={handleWishlistToggle} isWishlisted={wishlisted.has(p.id)} onQuickView={setQuickViewProduct} />)}
      </HorizontalScroll>

      <footer className="bg-gray-900 text-gray-300 pt-12 pb-6 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid sm:grid-cols-2 lg:grid-cols-5 gap-8">
          <div className="lg:col-span-2">
            <h3 className="text-white font-bold text-lg mb-3">{DEFAULTS.companyName}</h3>
            <p className="text-sm text-gray-400 leading-relaxed mb-4">متجرك الموثوق للمنتجات الطازجة والمواد البقالة وأسعار الجملة.</p>
            <NewsletterForm />
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm">روابط سريعة</h4>
            <div className="space-y-2 text-sm">
              <Link href="/products" className="block hover:text-white text-gray-400 transition-colors">المنتجات</Link>
              <Link href="/cart" className="block hover:text-white text-gray-400 transition-colors">عربة التسوق</Link>
              <Link href="/orders" className="block hover:text-white text-gray-400 transition-colors">طلباتي</Link>
              <Link href="/track-order" className="block hover:text-white text-gray-400 transition-colors">تتبع الطلب</Link>
            </div>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm">الشركة</h4>
            <div className="space-y-2 text-sm">
              <Link href="/about" className="block hover:text-white text-gray-400 transition-colors">من نحن</Link>
              <Link href="/privacy" className="block hover:text-white text-gray-400 transition-colors">سياسة الخصوصية</Link>
              <Link href="/terms" className="block hover:text-white text-gray-400 transition-colors">الشروط والأحكام</Link>
              <Link href="/blog" className="block hover:text-white text-gray-400 transition-colors">المدونة</Link>
            </div>
          </div>
          <div>
            <h4 className="text-white font-semibold mb-3 text-sm">تواصل معنا</h4>
            <div className="space-y-2 text-sm">
              <a href={`tel:${DEFAULTS.companyPhone}`} className="block hover:text-white text-gray-400 transition-colors">{DEFAULTS.companyPhone}</a>
              <a href={`https://wa.me/${DEFAULTS.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="block hover:text-white text-gray-400 transition-colors">واتساب</a>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-gray-800 text-center text-xs text-gray-500">
          <p>&copy; {new Date().getFullYear()} {DEFAULTS.companyName}. جميع الحقوق محفوظة.</p>
        </div>
      </footer>

      <a href={`https://wa.me/${DEFAULTS.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="fixed bottom-6 left-6 z-50 bg-green-500 text-white w-14 h-14 rounded-full shadow-lg flex items-center justify-center hover:bg-green-600 hover:scale-110 transition-all duration-300 hover:shadow-xl" aria-label="الدردشة عبر واتساب">
        <MessageCircleIcon size={28} />
      </a>
    </div>
  );
}
