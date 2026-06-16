"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { authFetch } from "@/lib/auth-client";
import ImageUpload from "@/components/dashboard/ImageUpload";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { Skeleton } from "@/components/ui/shared";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [form, setForm] = useState({
    name: "", slug: "", sku: "", barcode: "", description: "", shortDescription: "",
    price: "", wholesalePrice: "", costPrice: "", stock: "0", minStockAlert: "5",
    categoryId: "", isActive: true, isFeatured: false, imageUrl: "",
  });
  const [variants, setVariants] = useState<any[]>([]);
  const [newVariant, setNewVariant] = useState({ name: "", sku: "" });
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustNote, setAdjustNote] = useState("");
  const [confirmVariantDelete, setConfirmVariantDelete] = useState<number | null>(null);

  useEffect(() => {
    Promise.all([
      authFetch(`/api/admin/products/${params.id}`).then((r) => r.json()),
      authFetch("/api/categories").then((r) => r.json()),
      authFetch(`/api/admin/products/${params.id}/variants`).then((r) => r.json()),
    ]).then(([productData, catData, variantData]) => {
      if (productData.success && productData.data.product) {
        const p = productData.data.product;
        setForm({
          name: p.name, slug: p.slug, sku: p.sku || "", barcode: p.barcode || "",
          description: p.description || "", shortDescription: p.shortDescription || "",
          price: String(p.price), wholesalePrice: p.wholesalePrice ? String(p.wholesalePrice) : "",
          costPrice: p.costPrice ? String(p.costPrice) : "", stock: String(p.stock),
          minStockAlert: String(p.minStockAlert), categoryId: String(p.categoryId),
          isActive: p.isActive, isFeatured: p.isFeatured, imageUrl: p.imageUrl || "",
        });
      }
      if (catData.success) setCategories(catData.data.categories);
      if (variantData.success) setVariants(variantData.data.variants || []);
      setLoading(false);
    });
  }, [params.id]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const res = await authFetch(`/api/admin/products/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: form.name, slug: form.slug || undefined, sku: form.sku || null, barcode: form.barcode || null,
          description: form.description || null, shortDescription: form.shortDescription || null,
          price: parseFloat(form.price), wholesalePrice: form.wholesalePrice ? parseFloat(form.wholesalePrice) : null,
          costPrice: form.costPrice ? parseFloat(form.costPrice) : null, stock: parseInt(form.stock),
          minStockAlert: parseInt(form.minStockAlert), categoryId: parseInt(form.categoryId),
          isActive: form.isActive, isFeatured: form.isFeatured, imageUrl: form.imageUrl || null,
        }),
      });
      const data = await res.json();
      if (data.success) router.push("/dashboard/products");
      else setError(data.message);
    } catch (e) { console.error("Dashboard error:", e); setError("فشل تحديث المنتج"); }
    setSaving(false);
  }

  async function addVariant() {
    if (!newVariant.name) return;
    await authFetch(`/api/admin/products/${params.id}/variants`, { method: "POST", body: JSON.stringify(newVariant) });
    setNewVariant({ name: "", sku: "" });
    const res = await authFetch(`/api/admin/products/${params.id}/variants`);
    const d = await res.json();
    if (d.success) setVariants(d.data.variants || []);
  }

  async function handleVariantUpdate(variantId: number, field: string, value: string) {
    const body: any = { variantId };
    body[field] = field === "stock" ? parseInt(value) || 0 : parseFloat(value) || null;
    await authFetch(`/api/admin/products/${params.id}/variants`, { method: "PATCH", body: JSON.stringify(body) });
  }

  async function deleteVariant(variantId: number) {
    await authFetch(`/api/admin/products/${params.id}/variants`, { method: "DELETE", body: JSON.stringify({ variantId }) });
    setVariants((prev) => prev.filter((v) => v.id !== variantId));
  }

  async function handleStockAdjust() {
    if (!adjustQty) return;
    try {
      await authFetch("/api/admin/inventory", {
        method: "POST",
        body: JSON.stringify({ productId: parseInt(params.id as string), quantity: parseInt(adjustQty), note: adjustNote || undefined }),
      });
      setAdjustQty("");
      setAdjustNote("");
      setForm({ ...form, stock: String(parseInt(form.stock) + parseInt(adjustQty)) });
    } catch (e) { console.error("Dashboard error:", e); setError("فشل تعديل المخزون"); }
  }

  if (loading) return (
    <div className="max-w-2xl mx-auto" dir="rtl">
      <Skeleton className="h-7 w-36 mb-6" />
      <div className="card p-6 space-y-4">
        <Skeleton className="h-4 w-12 mb-1" />
        <Skeleton className="h-10 w-full rounded-lg" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[1,2,3].map((i) => <Skeleton key={i} className="h-10 w-full rounded-lg" />)}
        </div>
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-10 w-32 rounded-lg" />
      </div>
    </div>
  );

  return (
    <div className="max-w-2xl mx-auto" dir="rtl">
      <PageHeader title="تعديل المنتج" />

      <form onSubmit={handleSubmit} className="card p-6 space-y-4">
        {error && <div className="alert alert-error">{error}</div>}

        <div>
          <label className="block text-sm font-medium mb-1">الاسم *</label>
          <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input w-full" />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">الرابط المختصر</label>
            <input type="text" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} className="input w-full" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">رمز المنتج</label>
            <input type="text" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} className="input w-full" />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">السعر *</label>
            <input type="number" step="0.01" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="input w-full" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">سعر الجملة</label>
            <input type="number" step="0.01" value={form.wholesalePrice} onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })} className="input w-full" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">سعر التكلفة</label>
            <input type="number" step="0.01" value={form.costPrice} onChange={(e) => setForm({ ...form, costPrice: e.target.value })} className="input w-full" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">المخزون الحالي</label>
            <div className="flex gap-2">
              <input type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="input flex-1" />
              <button type="button" onClick={() => setForm({ ...form, stock: String(parseInt(form.stock || "0") + 1) })} className="btn btn-secondary btn-sm">+1</button>
              <button type="button" onClick={() => setForm({ ...form, stock: String(Math.max(0, parseInt(form.stock || "0") - 1)) })} className="btn btn-secondary btn-sm">-1</button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">تنبيه الحد الأدنى للمخزون</label>
            <input type="number" value={form.minStockAlert} onChange={(e) => setForm({ ...form, minStockAlert: e.target.value })} className="input w-full" />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium mb-1">الفئة *</label>
          <select required value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="input w-full">
            <option value="">اختر الفئة</option>
            {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>

        <div>
          <ImageUpload currentImage={form.imageUrl || null} onUpload={(url) => setForm(prev => ({ ...prev, imageUrl: url }))} label="صورة المنتج" />
        </div>

        <div className="border-t border-outline-variant/40 pt-6 mt-4">
          <h3 className="font-bold text-lg mb-3">تعديل سريع للمخزون</h3>
          <div className="flex gap-2 items-end">
            <div className="flex-1">
              <label className="block text-xs font-medium mb-1">الكمية (+ للإضافة، - للخصم)</label>
              <input type="number" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} className="input w-full" placeholder="مثلاً: 10 أو -5" />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium mb-1">سبب التعديل (اختياري)</label>
              <input type="text" value={adjustNote} onChange={(e) => setAdjustNote(e.target.value)} className="input w-full" placeholder="مثلاً: مرتجع من مورد" />
            </div>
            <button type="button" onClick={handleStockAdjust} disabled={!adjustQty} className="btn btn-secondary mb-0">تطبيق</button>
          </div>
        </div>

        <div className="flex gap-4 pt-4">
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? (<><span className="spinner spinner-sm spinner-white" /> حفظ...</>) : "حفظ التغييرات"}
          </button>
          <button type="button" onClick={() => router.back()} className="btn btn-secondary">إلغاء</button>
        </div>

        <div className="border-t border-outline-variant/40 pt-6 mt-4">
          <h3 className="font-bold text-lg mb-3">مواصفات المنتج (مقاس/لون/وزن)</h3>
          <div className="space-y-2 mb-4">
            {variants.map((v: any) => (
              <div key={v.id} className="flex items-center gap-3 bg-surface-container-low p-3 rounded-xl">
                <span className="flex-1 font-medium text-sm">{v.name}</span>
                {v.sku && <span className="text-xs text-on-surface-variant">كود: {v.sku}</span>}
                <input type="number" placeholder="السعر" defaultValue={v.price || ""} onBlur={(e) => handleVariantUpdate(v.id, "price", e.target.value)} className="input input-sm w-20" />
                <input type="number" placeholder="المخزون" defaultValue={v.stock} onBlur={(e) => handleVariantUpdate(v.id, "stock", e.target.value)} className="input input-sm w-20" />
                <button type="button" onClick={() => setConfirmVariantDelete(v.id)} className="btn btn-ghost btn-sm text-error">
                  <MaterialIcon icon="delete" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input placeholder="المواصفة (مثلاً: 1 كيلو)" value={newVariant.name} onChange={(e) => setNewVariant({ ...newVariant, name: e.target.value })} className="input flex-1" />
            <input placeholder="كود المخزون" value={newVariant.sku} onChange={(e) => setNewVariant({ ...newVariant, sku: e.target.value })} className="input w-32" />
            <button type="button" onClick={addVariant} className="btn btn-secondary">إضافة مواصفة</button>
          </div>
        </div>
      </form>

      <ConfirmModal
        open={confirmVariantDelete !== null}
        title="حذف المواصفة"
        message="هل أنت متأكد من حذف هذه المواصفة؟"
        danger
        onConfirm={() => {
          if (confirmVariantDelete !== null) {
            deleteVariant(confirmVariantDelete);
            setConfirmVariantDelete(null);
          }
        }}
        onCancel={() => setConfirmVariantDelete(null)}
      />
    </div>
  );
}
