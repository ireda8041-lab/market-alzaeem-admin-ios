"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { Skeleton } from "@/components/ui/shared";
import { DashboardImage } from "@/components/dashboard/DashboardImage";

interface Product {
  id: number; name: string; slug: string; sku: string | null; barcode: string | null;
  description: string | null; shortDescription: string | null;
  price: number; wholesalePrice: number | null; costPrice: number | null;
  stock: number; minStockAlert: number; isActive: boolean; isFeatured: boolean;
  imageUrl: string | null; images: { url: string }[];
  category: { id: number; name: string; parentId: number | null } | null;
  createdAt: string; updatedAt: string;
  _count: { orderItems: number; cartItems: number };
}

export default function ProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { addToast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeImage, setActiveImage] = useState(0);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const productId = Number(params.id);

  useEffect(() => {
    if (!productId) return;
    setLoading(true);
    authFetch(`/api/admin/products/${productId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setProduct(d.data.product);
        else addToast("فشل تحميل المنتج", "error");
      })
      .catch(() => addToast("فشل تحميل المنتج", "error"))
      .finally(() => setLoading(false));
  }, [productId]);

  async function handleDelete() {
    try {
      await authFetch(`/api/admin/products/${productId}`, { method: "DELETE" });
      addToast("تم حذف المنتج", "success");
      router.push("/dashboard/products");
    } catch {
      addToast("فشل الحذف", "error");
    }
    setConfirmDelete(false);
  }

  async function toggleActive() {
    if (!product) return;
    try {
      await authFetch(`/api/admin/products/${productId}/toggle`, { method: "PATCH" });
      setProduct({ ...product, isActive: !product.isActive });
      addToast(product.isActive ? "تم التعطيل" : "تم التفعيل", "success");
    } catch { addToast("فشل التحديث", "error"); }
  }

  async function toggleFeatured() {
    if (!product) return;
    try {
      await authFetch(`/api/admin/products/${productId}`, {
        method: "PATCH", body: JSON.stringify({ isFeatured: !product.isFeatured }),
      });
      setProduct({ ...product, isFeatured: !product.isFeatured });
      addToast(product.isFeatured ? "إزالة من المميزة" : "إضافة للمميزة", "success");
    } catch { addToast("فشل التحديث", "error"); }
  }

  if (loading) {
    return (
      <div className="space-y-6" dir="rtl">
        <div className="flex items-center gap-4">
          <Skeleton className="h-10 w-10 rounded-xl" />
          <div><Skeleton className="h-6 w-48 mb-2" /><Skeleton className="h-4 w-32" /></div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2"><Skeleton className="h-80 rounded-2xl" /></div>
          <div className="space-y-4"><Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="text-center py-20" dir="rtl">
        <p className="text-on-surface-variant">المنتج غير موجود</p>
        <Link href="/dashboard/products" className="btn btn-primary mt-4">العودة للمنتجات</Link>
      </div>
    );
  }

  const allImages = product.imageUrl
    ? [{ url: product.imageUrl }, ...product.images]
    : product.images.length > 0 ? product.images : [];

  return (
    <div className="space-y-6" dir="rtl">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="btn btn-ghost btn-sm p-2 rounded-xl" aria-label="رجوع">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <div>
            <h1 className="page-title" style={{ fontFamily: "var(--font-headline)" }}>{product.name}</h1>
            <p className="page-subtitle dir-ltr">{product.sku || product.slug}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href={`/dashboard/products/${productId}/edit`} className="btn btn-primary">
            تعديل المنتج
          </Link>
          <button onClick={() => setConfirmDelete(true)} className="btn btn-danger">حذف</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6 rounded-2xl">
            {allImages.length > 0 ? (
              <div className="space-y-4">
                <DashboardImage src={allImages[activeImage]?.url} className="w-full aspect-square rounded-xl" icon="image" />
                {allImages.length > 1 && (
                  <div className="flex gap-2 overflow-x-auto pb-2">
                    {allImages.map((img, i) => (
                      <button key={i} onClick={() => setActiveImage(i)}
                        className={`w-16 h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${activeImage === i ? "border-brand" : "border-transparent opacity-60 hover:opacity-100"}`}>
                        <DashboardImage src={img.url} className="w-full h-full rounded-lg" icon="image" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="aspect-video bg-surface-secondary rounded-xl flex items-center justify-center">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              </div>
            )}
          </div>

          <div className="card p-6 rounded-2xl">
            <h3 className="text-lg font-bold mb-4" style={{ fontFamily: "var(--font-headline)" }}>الوصف</h3>
            {product.description ? (
              <div className="text-sm text-text-secondary leading-relaxed whitespace-pre-wrap">{product.description}</div>
            ) : (
              <p className="text-sm text-on-surface-variant">لا يوجد وصف</p>
            )}
          </div>

          {product.shortDescription && (
            <div className="card p-6 rounded-2xl">
              <h3 className="text-lg font-bold mb-4" style={{ fontFamily: "var(--font-headline)" }}>وصف مختصر</h3>
              <p className="text-sm text-text-secondary">{product.shortDescription}</p>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="card p-6 rounded-2xl space-y-5">
            <h3 className="text-lg font-bold" style={{ fontFamily: "var(--font-headline)" }}>معلومات المنتج</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-border-light">
                <span className="text-sm text-on-surface-variant">الفئة</span>
                <span className="text-sm font-semibold">{product.category?.name || "بدون فئة"}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-border-light">
                <span className="text-sm text-on-surface-variant">رمز المخزون</span>
                <span className="text-sm dir-ltr font-mono">{product.sku || "—"}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-border-light">
                <span className="text-sm text-on-surface-variant">الباركود</span>
                <span className="text-sm dir-ltr font-mono">{product.barcode || "—"}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-border-light">
                <span className="text-sm text-on-surface-variant">الحالة</span>
                <span className={`badge ${product.isActive ? "badge-success" : "badge-danger"}`}>{product.isActive ? "نشط" : "غير نشط"}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-border-light">
                <span className="text-sm text-on-surface-variant">مميز</span>
                <span className={`badge ${product.isFeatured ? "badge-warning" : "badge-neutral"}`}>{product.isFeatured ? "نعم" : "لا"}</span>
              </div>
              <div className="flex justify-between items-center py-3 border-b border-border-light">
                <span className="text-sm text-on-surface-variant">تاريخ الإضافة</span>
                <span className="text-sm">{new Date(product.createdAt).toLocaleDateString("ar-EG")}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-sm text-on-surface-variant">آخر تحديث</span>
                <span className="text-sm">{new Date(product.updatedAt).toLocaleDateString("ar-EG")}</span>
              </div>
            </div>
          </div>

          <div className="card p-6 rounded-2xl space-y-5">
            <h3 className="text-lg font-bold" style={{ fontFamily: "var(--font-headline)" }}>التسعير</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center py-3 border-b border-border-light">
                <span className="text-sm text-on-surface-variant">سعر التجزئة</span>
                <span className="text-lg font-bold text-brand">{product.price.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} <span className="text-xs font-normal text-on-surface-variant">ج.م</span></span>
              </div>
              {product.wholesalePrice && (
                <div className="flex justify-between items-center py-3 border-b border-border-light">
                  <span className="text-sm text-on-surface-variant">سعر الجملة</span>
                  <span className="text-lg font-bold">{product.wholesalePrice.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} <span className="text-xs font-normal text-on-surface-variant">ج.م</span></span>
                </div>
              )}
              {product.costPrice && (
                <div className="flex justify-between items-center py-3 border-b border-border-light">
                  <span className="text-sm text-on-surface-variant">سعر التكلفة</span>
                  <span className="text-sm font-semibold">{product.costPrice.toLocaleString("ar-EG", { minimumFractionDigits: 2 })} <span className="text-xs text-on-surface-variant">ج.م</span></span>
                </div>
              )}
              {product.costPrice && product.price > 0 && (
                <div className="flex justify-between items-center py-3">
                  <span className="text-sm text-on-surface-variant">الهامش</span>
                  <span className="text-sm font-semibold text-success">{(((product.price - product.costPrice) / product.price) * 100).toFixed(1)}%</span>
                </div>
              )}
            </div>
          </div>

          <div className="card p-6 rounded-2xl space-y-5">
            <h3 className="text-lg font-bold" style={{ fontFamily: "var(--font-headline)" }}>المخزون</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-on-surface-variant">المخزون</span>
                    <span className={`font-bold ${product.stock <= product.minStockAlert ? "text-danger" : "text-text"}`}>{product.stock}</span>
                  </div>
                  <div className="h-2 bg-surface-secondary rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${product.stock <= product.minStockAlert ? "bg-danger" : "bg-brand"}`}
                      style={{ width: `${Math.min(100, (product.stock / Math.max(1, product.minStockAlert || 10) / 3) * 100)}%` }} />
                  </div>
                </div>
              </div>
              <div className="flex justify-between items-center py-2 border-t border-border-light">
                <span className="text-sm text-on-surface-variant">حد التنبيه</span>
                <span className="text-sm font-semibold">{product.minStockAlert}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-t border-border-light">
                <span className="text-sm text-on-surface-variant">تم بيعه في</span>
                <span className="text-sm font-semibold">{product._count.orderItems} طلب</span>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <button onClick={toggleActive} className={`btn flex-1 ${product.isActive ? "btn-warning" : "btn-success"}`}>
              {product.isActive ? "تعطيل" : "تفعيل"}
            </button>
            <button onClick={toggleFeatured} className={`btn flex-1 ${product.isFeatured ? "btn-secondary" : "btn-warning"}`}>
              {product.isFeatured ? "إزالة مميز" : "تمييز"}
            </button>
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmDelete}
        title="حذف المنتج"
        message={`هل أنت متأكد من حذف "${product.name}"؟ لا يمكن التراجع عن هذا الإجراء.`}
        danger
        confirmLabel="حذف"
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
