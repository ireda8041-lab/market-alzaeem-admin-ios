"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { authFetch } from "@/lib/auth-client";
import ImageUpload from "@/components/dashboard/ImageUpload";
import { DashboardImage } from "@/components/dashboard/DashboardImage";
import { useToast } from "@/components/ui/toast";

function MaterialIcon({ icon, className = "", fill = false }: { icon: string; className?: string; fill?: boolean }) {
  return (
    <span
      className={`material-symbols-outlined ${className}`}
      style={{ fontVariationSettings: fill ? "'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24" : undefined, fontSize: "1.25rem", lineHeight: 1, verticalAlign: "middle" }}
    >
      {icon}
    </span>
  );
}

const productSchema = z.object({
  name: z.string().min(1, "الاسم مطلوب"),
  slug: z.string().optional(),
  sku: z.string().optional(),
  barcode: z.string().max(13).optional(),
  price: z.number().positive("السعر يجب أن يكون أكبر من 0"),
  wholesalePrice: z.number().positive().optional().or(z.literal(0)),
  costPrice: z.number().positive().optional().or(z.literal(0)),
  stock: z.number().int().min(0, "المخزون لا يمكن أن يكون سالباً"),
  minStockAlert: z.number().int().min(0),
  categoryId: z.number().int().positive("الفئة مطلوبة"),
  shortDescription: z.string().optional(),
  description: z.string().optional(),
  isActive: z.boolean(),
  isFeatured: z.boolean(),
  imageUrl: z.string().optional().nullable(),
  images: z.array(z.string()).optional(),
  metaTitle: z.string().max(70).optional(),
  metaDescription: z.string().max(160).optional(),
});

interface Variant {
  name: string;
  sku: string;
  price: string;
  stock: string;
}

export default function CreateProductPage() {
  const router = useRouter();
  const { addToast } = useToast();
  const [loading, setLoading] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    name: "", slug: "", sku: "", barcode: "", description: "", shortDescription: "",
    price: "", wholesalePrice: "", costPrice: "", stock: "0", minStockAlert: "5",
    categoryId: "", isActive: true, isFeatured: false, imageUrl: "",
    metaTitle: "", metaDescription: "",
  });
  const [images, setImages] = useState<string[]>([]);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string; parentId: number | null }>>([]);
  const [searchCategory, setSearchCategory] = useState("");

  useEffect(() => {
    authFetch("/api/categories")
      .then((r) => r.json())
      .then((d) => { if (d.success) setCategories(d.data.categories); })
      .catch((e) => { console.error("Dashboard error:", e); });
  }, []);

  const filteredCategories = categories.filter((c) =>
    c.name.toLowerCase().includes(searchCategory.toLowerCase())
  );

  function autoGenerateSlug(name: string) {
    return name
      .trim()
      .replace(/\s+/g, "-")
      .replace(/[^\w\u0600-\u06FF-]/g, "")
      .toLowerCase();
  }

  function handleNameChange(name: string) {
    setForm((prev) => ({
      ...prev,
      name,
      slug: prev.slug || autoGenerateSlug(name),
      metaTitle: prev.metaTitle || name,
    }));
  }

  function handleSlugBlur() {
    if (!form.slug) {
      setForm((prev) => ({ ...prev, slug: autoGenerateSlug(prev.name) }));
    }
  }

  function addVariant() {
    setVariants((prev) => [...prev, { name: "", sku: "", price: "", stock: "0" }]);
  }

  function updateVariant(index: number, field: keyof Variant, value: string) {
    setVariants((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  }

  function removeVariant(index: number) {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrors({});
    setLoading(true);
    try {
      const body: Record<string, unknown> = {
        name: form.name,
        slug: form.slug || undefined,
        sku: form.sku || null,
        barcode: form.barcode || null,
        description: form.description || null,
        shortDescription: form.shortDescription || null,
        price: parseFloat(form.price),
        wholesalePrice: form.wholesalePrice ? parseFloat(form.wholesalePrice) : null,
        costPrice: form.costPrice ? parseFloat(form.costPrice) : null,
        stock: parseInt(form.stock),
        minStockAlert: parseInt(form.minStockAlert),
        categoryId: parseInt(form.categoryId),
        isActive: form.isActive,
        isFeatured: form.isFeatured,
        imageUrl: form.imageUrl || null,
        images: images.length > 0 ? images : null,
        metaTitle: form.metaTitle || null,
        metaDescription: form.metaDescription || null,
      };

      const parsed = productSchema.safeParse({ ...body, price: body.price as number, stock: body.stock as number, minStockAlert: body.minStockAlert as number, categoryId: body.categoryId as number });
      if (!parsed.success) {
        const fieldErrors: Record<string, string> = {};
        parsed.error.issues.forEach((err) => { fieldErrors[err.path[0] as string] = err.message; });
        setErrors(fieldErrors);
        setLoading(false);
        return;
      }

      if (variants.length > 0) {
        body.variants = variants.map((v) => ({
          name: v.name,
          sku: v.sku || null,
          price: parseFloat(v.price) || 0,
          stock: parseInt(v.stock) || 0,
        }));
      }

      const res = await authFetch("/api/admin/products", {
        method: "POST",
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (data.success) {
        addToast("تم إنشاء المنتج بنجاح", "success");
        router.push("/dashboard/products");
      } else {
        if (data.field) setErrors({ [data.field]: data.message });
        else addToast(data.message || "فشل إنشاء المنتج", "error");
      }
    } catch {
      addToast("فشل إنشاء المنتج", "error");
    }
    setLoading(false);
  }

  async function generateWithAI() {
    if (!form.name) return;
    setAiLoading(true);
    try {
      const category = categories.find((c) => c.id.toString() === form.categoryId);
      const res = await authFetch("/api/admin/ai/describe-product", {
        method: "POST",
        body: JSON.stringify({
          name: form.name, category: category?.name,
          price: form.price ? parseFloat(form.price) : undefined,
          wholesalePrice: form.wholesalePrice ? parseFloat(form.wholesalePrice) : undefined,
        }),
      });
      const data = await res.json();
      if (data.success && data.data.description) {
        setForm((prev) => ({
          ...prev,
          description: data.data.description,
          shortDescription: data.data.shortDescription || prev.shortDescription,
          metaDescription: prev.metaDescription || data.data.metaDescription || "",
        }));
        addToast("تم توليد الوصف بنجاح", "success");
      }
    } catch {
      addToast("فشل توليد الوصف", "error");
    }
    setAiLoading(false);
  }

  return (
    <div dir="rtl" className="max-w-7xl mx-auto px-6 py-8">
      {loading && (
        <div className="space-y-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
            <div className="skeleton h-10 w-48" />
            <div className="flex gap-3"><div className="skeleton h-10 w-24" /><div className="skeleton h-10 w-32" /></div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 space-y-8">
              {[1, 2, 3].map(i => <div key={i} className="card p-8"><div className="skeleton h-48 w-full" /></div>)}
            </div>
            <div className="lg:col-span-4 space-y-8">
              {[1, 2, 3].map(i => <div key={i} className="card p-8"><div className="skeleton h-32 w-full" /></div>)}
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10">
        <div>
          <h2 className="text-4xl font-headline font-bold text-on-surface tracking-tight mb-1">إضافة منتج جديد</h2>
          <p className="text-on-surface-variant">املأ التفاصيل أدناه لإنشاء منتج جديد في متجرك.</p>
        </div>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => router.back()} className="px-6 py-2.5 rounded-lg border border-outline-variant text-on-surface hover:bg-surface-container-high transition-all font-bold">
            إلغاء
          </button>
          <button type="submit" disabled={loading} form="product-form" className="px-8 py-2.5 rounded-lg bg-primary text-on-primary hover:brightness-110 transition-all font-bold shadow-sm">
            {loading ? "جاري الحفظ..." : "حفظ المنتج"}
          </button>
        </div>
      </div>

      <form id="product-form" onSubmit={handleSubmit}>
        {Object.keys(errors).length > 0 && (
          <div className="alert alert-error space-y-1 mb-6">
            {Object.values(errors).map((msg, i) => <p key={i}>{msg}</p>)}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="info" className="text-primary" />
                المعلومات الأساسية
              </h3>
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">اسم المنتج *</label>
                  <input type="text" required value={form.name}
                    onChange={(e) => handleNameChange(e.target.value)}
                    className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg px-4 py-3 text-on-surface transition-all"
                    placeholder="مثلاً: قميص كتان فاخر" />
                  {errors.name && <p className="form-hint">{errors.name}</p>}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">الرابط الدائم (Slug)</label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-r-lg border border-l-0 border-outline-variant/60 bg-surface-container text-on-surface-variant text-sm">/products/</span>
                      <input type="text" value={form.slug}
                        onChange={(e) => setForm({ ...form, slug: e.target.value })}
                        onBlur={handleSlugBlur}
                        className="w-full bg-surface-bright border border-outline-variant/60 rounded-l-lg px-4 py-3 text-on-surface transition-all text-left"
                        dir="ltr" placeholder="luxury-linen-shirt" />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">الوصف</label>
                  <div className="flex items-center justify-between mb-1">
                    <button type="button" onClick={generateWithAI} disabled={aiLoading || !form.name}
                      className="flex items-center gap-1.5 px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-all text-sm font-bold">
                      <MaterialIcon icon="auto_awesome" />
                      {aiLoading ? "جاري التوليد..." : "توليد بالذكاء الاصطناعي"}
                    </button>
                  </div>
                  <textarea value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg p-4 text-on-surface resize-none transition-all"
                    placeholder="اكتب تفاصيل المنتج هنا..." rows={6} />
                </div>
              </div>
            </section>

            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="inventory" className="text-primary" />
                المخزون والمستودع
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">وحدة حفظ المخزون (SKU)</label>
                  <input type="text" value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg px-4 py-3 text-on-surface transition-all"
                    placeholder="SHRT-001-L" />
                </div>
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">الباركود</label>
                  <input type="text" value={form.barcode}
                    onChange={(e) => {
                      const v = e.target.value.replace(/[^0-9]/g, "").slice(0, 13);
                      setForm({ ...form, barcode: v });
                    }}
                    className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg px-4 py-3 text-on-surface transition-all"
                    placeholder="123456789012" maxLength={13} />
                  {form.barcode.length > 0 && form.barcode.length < 13 && (
                    <p className="form-hint">الباركود يجب أن يكون 13 رقم</p>
                  )}
                </div>
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">الكمية المتوفرة *</label>
                  <input type="number" value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg px-4 py-3 text-on-surface transition-all"
                    placeholder="0" />
                  {errors.stock && <p className="form-hint">{errors.stock}</p>}
                </div>
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">تنبيه انخفاض المخزون</label>
                  <input type="number" value={form.minStockAlert}
                    onChange={(e) => setForm({ ...form, minStockAlert: e.target.value })}
                    className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg px-4 py-3 text-on-surface transition-all"
                    placeholder="5" />
                </div>
              </div>
            </section>

            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="payments" className="text-primary" />
                التسعير
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">سعر التجزئة *</label>
                  <div className="relative">
                    <input type="number" step="0.01" required value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg pr-4 pl-12 py-3 text-on-surface transition-all"
                      placeholder="0.00" />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-xs">ر.س</span>
                  </div>
                  {errors.price && <p className="form-hint">{errors.price}</p>}
                </div>
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">سعر الجملة</label>
                  <div className="relative">
                    <input type="number" step="0.01" value={form.wholesalePrice}
                      onChange={(e) => setForm({ ...form, wholesalePrice: e.target.value })}
                      className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg pr-4 pl-12 py-3 text-on-surface transition-all"
                      placeholder="0.00" />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-xs">ر.س</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">تكلفة المنتج</label>
                  <div className="relative">
                    <input type="number" step="0.01" value={form.costPrice}
                      onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
                      className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg pr-4 pl-12 py-3 text-on-surface transition-all"
                      placeholder="0.00" />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant font-bold text-xs">ر.س</span>
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="category" className="text-primary" />
                التصنيف والتنظيم
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">التصنيف *</label>
                  <div className="relative">
                    <input type="text" value={searchCategory}
                      onChange={(e) => setSearchCategory(e.target.value)}
                      className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg px-4 py-3 text-on-surface transition-all mb-2"
                      placeholder="ابحث عن فئة..." />
                    <select required value={form.categoryId}
                      onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                      className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg px-4 py-3 text-on-surface appearance-none"
                      size={Math.min(filteredCategories.length + 1, 6)}>
                      <option value="">اختر تصنيفاً</option>
                      {filteredCategories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  {errors.categoryId && <p className="form-hint">{errors.categoryId}</p>}
                </div>
              </div>
            </section>

            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="description" className="text-primary" />
                وصف مختصر
              </h3>
              <textarea value={form.shortDescription}
                onChange={(e) => setForm({ ...form, shortDescription: e.target.value })}
                className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg p-4 text-on-surface resize-none transition-all"
                rows={2} placeholder="وصف قصير يظهر في بطاقة المنتج" />
            </section>

            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="data_array" className="text-primary" />
                المتغيرات (أحجام / ألوان)
              </h3>
              {variants.length === 0 && (
                <p className="text-xs text-on-surface-variant py-4 text-center">لم تضف أي متغيرات بعد</p>
              )}
              {variants.map((v, idx) => (
                <div key={idx} className="flex items-center gap-2 p-3 bg-surface-bright rounded-lg mb-2 border border-outline-variant/40">
                  <input type="text" value={v.name} placeholder="الاسم (م: كبير)"
                    onChange={(e) => updateVariant(idx, "name", e.target.value)}
                    className="flex-1 bg-transparent border border-outline-variant/60 rounded-lg px-3 py-2 text-sm" />
                  <input type="text" value={v.sku} placeholder="كود المخزون"
                    onChange={(e) => updateVariant(idx, "sku", e.target.value)}
                    className="w-24 bg-transparent border border-outline-variant/60 rounded-lg px-3 py-2 text-sm" dir="ltr" />
                  <input type="number" step="0.01" value={v.price} placeholder="السعر"
                    onChange={(e) => updateVariant(idx, "price", e.target.value)}
                    className="w-20 bg-transparent border border-outline-variant/60 rounded-lg px-3 py-2 text-sm" />
                  <input type="number" value={v.stock} placeholder="المخزون"
                    onChange={(e) => updateVariant(idx, "stock", e.target.value)}
                    className="w-16 bg-transparent border border-outline-variant/60 rounded-lg px-3 py-2 text-sm" />
                  <button type="button" onClick={() => removeVariant(idx)} className="p-2 hover:bg-error-container/20 rounded-lg text-error transition-all">
                    <MaterialIcon icon="delete" />
                  </button>
                </div>
              ))}
              <button type="button" onClick={addVariant} className="w-full mt-3 p-3 border-2 border-dashed border-outline-variant/60 rounded-lg text-on-surface-variant hover:border-primary/50 hover:text-primary transition-all flex items-center justify-center gap-2 text-sm font-bold">
                <MaterialIcon icon="add" />
                إضافة متغير
              </button>
            </section>

            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="travel_explore" className="text-primary" />
                إعدادات SEO
              </h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">وسم العنوان</label>
                  <input type="text" value={form.metaTitle}
                    onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
                    className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg px-4 py-3 text-on-surface transition-all"
                    placeholder="عنوان صفحة المنتج في محركات البحث" maxLength={70} />
                  <p className="text-xs text-on-surface-variant mt-1 mr-1">{form.metaTitle.length}/70 حرف</p>
                </div>
                <div>
                  <label className="block text-sm font-bold text-on-surface-variant mb-2 mr-1">وصف محرك البحث</label>
                  <textarea value={form.metaDescription}
                    onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
                    className="w-full bg-surface-bright border border-outline-variant/60 rounded-lg p-4 text-on-surface resize-none transition-all"
                    rows={2} placeholder="وصف مختصر لمحركات البحث" maxLength={160} />
                  <p className="text-xs text-on-surface-variant mt-1 mr-1">{form.metaDescription.length}/160 حرف</p>
                </div>
              </div>
            </section>
          </div>

          <div className="lg:col-span-4 space-y-8">
            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="image" className="text-primary" />
                وسائط المنتج
              </h3>
              <div className="space-y-6">
                <ImageUpload
                  currentImage={form.imageUrl || null}
                  onUpload={(url) => setForm((prev) => ({ ...prev, imageUrl: url }))}
                  label="الصورة الرئيسية"
                />
                <div className="grid grid-cols-4 gap-3">
                  {images.map((img, idx) => (
                    <div key={idx} className="aspect-square rounded-lg bg-surface-container-highest border border-outline-variant/40 relative group overflow-hidden">
                      <DashboardImage src={img} className="w-full h-full" />
                      <button type="button" onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="absolute top-1 right-1 bg-error text-on-error rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <MaterialIcon icon="close" className="text-xs" />
                      </button>
                    </div>
                  ))}
                  <div className="aspect-square rounded-lg bg-surface-container border border-outline-variant/40 flex items-center justify-center cursor-pointer hover:border-primary/50 transition-all">
                    <ImageUpload
                      currentImage={null}
                      onUpload={(url) => setImages((prev) => [...prev, url])}
                      label="إضافة صورة"
                    />
                  </div>
                </div>
              </div>
            </section>

            <section className="bg-surface-container-low p-8 rounded-xl border border-outline-variant/30 shadow-sm">
              <h3 className="text-2xl font-headline font-semibold mb-6 flex items-center gap-2">
                <MaterialIcon icon="visibility" className="text-primary" />
                الحالة والظهور
              </h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-surface-bright rounded-lg border border-outline-variant/30">
                  <div className="flex flex-col">
                    <span className="font-bold text-on-surface text-sm">منتج نشط</span>
                    <span className="text-xs text-on-surface-variant">عرض المنتج في المتجر فوراً</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={form.isActive}
                      onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                      className="sr-only peer" />
                    <div className="w-12 h-6 peer-checked:bg-primary bg-surface-container-highest rounded-full relative transition-all after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-surface-container-lowest after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6"></div>
                  </label>
                </div>
                <div className="flex items-center justify-between p-4 bg-surface-bright rounded-lg border border-outline-variant/30">
                  <div className="flex flex-col">
                    <span className="font-bold text-on-surface text-sm">منتج مميز</span>
                    <span className="text-xs text-on-surface-variant">إظهار في قسم المنتجات المختارة</span>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" checked={form.isFeatured}
                      onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                      className="sr-only peer" />
                    <div className="w-12 h-6 peer-checked:bg-primary bg-surface-container-highest rounded-full relative transition-all after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-surface-container-lowest after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-6"></div>
                  </label>
                </div>
              </div>
            </section>
          </div>
        </div>
      </form>
    </div>
  );
}
