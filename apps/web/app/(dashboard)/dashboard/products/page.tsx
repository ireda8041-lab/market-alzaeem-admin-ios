"use client";
import { XIcon } from "@/components/ui/icons"
import { ButtonLoading } from "@/components/dashboard/ButtonLoading";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";
import { StatusBadge, ConfirmDialog } from "@/components/dashboard";
import { DashboardImage } from "@/components/dashboard/DashboardImage";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { useToast } from "@/components/ui/toast";

interface Product {
  id: number; name: string; slug: string; sku: string | null; barcode: string | null;
  price: number; wholesalePrice: number | null; costPrice: number | null;
  stock: number; minStockAlert: number; isActive: boolean; isFeatured: boolean;
  imageUrl: string | null;
  category: { id: number; name: string } | null;
  images: { url: string }[];
  _count: { orderItems: number; cartItems: number };
  createdAt: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [showImport, setShowImport] = useState(false);
  const [importCategory, setImportCategory] = useState("");
  const [importText, setImportText] = useState("");
  const [importResult, setImportResult] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [showPriceModal, setShowPriceModal] = useState(false);
  const [priceAdjustType, setPriceAdjustType] = useState<"percent" | "fixed">("percent");
  const [exporting, setExporting] = useState(false);
  const [priceAdjustValue, setPriceAdjustValue] = useState("");
  const [priceTarget, setPriceTarget] = useState<"retail" | "wholesale">("retail");
  const [confirmBatchAction, setConfirmBatchAction] = useState<string | null>(null);

  const { addToast } = useToast();

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), limit: "20" });
      if (search) params.set("search", search);
      if (filterCategory) params.set("categoryId", filterCategory);
      if (filterStatus === "active") params.set("isActive", "true");
      if (filterStatus === "inactive") params.set("isActive", "false");
      if (filterStatus === "low") params.set("lowStock", "true");
      if (filterStatus === "out") params.set("inStock", "false");

      const res = await authFetch(`/api/admin/products?${params}`);
      const data = await res.json();
      if (data.success) {
        setProducts(data.data.products);
        setTotalPages(data.data.pagination.totalPages);
        setTotal(data.data.pagination.total);
      }
    } catch { addToast("فشل تحميل المنتجات", "error"); }
    setLoading(false);
  }, [page, search, filterCategory, filterStatus]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    authFetch("/api/categories").then(r => r.json()).then(d => {
      if (d.success) setCategories(d.data.categories || []);
    }).catch(() => addToast("فشل تحميل التصنيفات", "error"));
  }, []);

  async function toggleActive(productId: number, current: boolean) {
    try {
      await authFetch(`/api/admin/products/${productId}/toggle`, { method: "PATCH" });
      fetchProducts();
    } catch { addToast("فشل التحديث", "error"); }
  }

  async function toggleFeatured(productId: number, current: boolean) {
    try {
      await authFetch(`/api/admin/products/${productId}`, {
        method: "PATCH", body: JSON.stringify({ isFeatured: !current }),
      });
      fetchProducts();
    } catch { addToast("فشل التحديث", "error"); }
  }

  async function deleteProduct() {
    if (!deleteTarget) return;
    try {
      await authFetch(`/api/admin/products/${deleteTarget.id}`, { method: "DELETE" });
      setDeleteTarget(null);
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id));
      fetchProducts();
    } catch { addToast("فشل الحذف", "error"); }
  }

  async function batchAction(action: string) {
    if (selectedIds.length === 0) return;

    try {
      await authFetch("/api/admin/products/batch", {
        method: "PATCH",
        body: JSON.stringify({ ids: selectedIds, action }),
      });
      setSelectedIds([]);
      fetchProducts();
    } catch { addToast("فشل العملية", "error"); }
  }

  async function handleBulkPriceUpdate() {
    if (!priceAdjustValue || selectedIds.length === 0) return;
    try {
      const action = priceAdjustType === "percent"
        ? (priceTarget === "retail" ? "adjustPricePercent" : "adjustWholesalePercent")
        : (priceTarget === "retail" ? "price" : "wholesalePrice");
      const value = parseFloat(priceAdjustValue);
      const res = await authFetch("/api/admin/products/batch", {
        method: "PATCH",
        body: JSON.stringify({ ids: selectedIds, action, value }),
      });
      const data = await res.json();
      if (data.success) {
        addToast(data.message || "تم التحديث", "success");
        setShowPriceModal(false);
        fetchProducts();
      } else {
        addToast(data.message || "فشل التحديث", "error");
      }
    } catch { addToast("فشل تحديث الأسعار", "error"); }
  }

  const toggleSelect = useCallback((id: number) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }, []);

  const toggleSelectAll = useCallback(() => {
    if (selectedIds.length === products.length) setSelectedIds([]);
    else setSelectedIds(products.map(p => p.id));
  }, [products, selectedIds]);

  const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
    <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
  );

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="page-header">
        <div>
          <h1 className="page-title">إدارة المنتجات</h1>
          <p className="page-subtitle">إجمالي المنتجات المسجلة: <span className="font-bold text-primary">{total.toLocaleString("ar-EG")}</span></p>
        </div>
        <div className="flex gap-3">
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 bg-success-light rounded-xl border border-success/20">
              <span className="text-xs text-success font-medium">{selectedIds.length}</span>
              <select onChange={(e) => { const val = e.target.value; if (val) { setConfirmBatchAction(val); setTimeout(() => { e.target.value = ""; }, 0); }}} className="select text-xs py-1 w-28">
                <option value="">تحديد...</option>
                <option value="activate">تفعيل</option>
                <option value="deactivate">تعطيل</option>
                <option value="markFeatured">تمييز مميز</option>
                <option value="delete">حذف</option>
              </select>
              <button onClick={() => setShowPriceModal(true)} className="btn btn-secondary btn-sm text-xs">تعديل الأسعار</button>
            </div>
          )}
          <ButtonLoading isLoading={exporting} loadingText="جاري التصدير...">
            <button onClick={async () => {
              setExporting(true);
              try {
                const res = await authFetch("/api/admin/products/export");
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url; a.download = `products-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
                URL.revokeObjectURL(url);
                addToast("تم تصدير المنتجات", "success");
              } catch { addToast("فشل التصدير", "error"); }
              setExporting(false);
            }} className="btn btn-secondary">
              <MaterialIcon icon="file_download" />
              <span>تصدير البيانات</span>
            </button>
          </ButtonLoading>
          <button onClick={() => { setShowImport(true); setImportResult(null); setImportText(""); }} className="btn btn-secondary">
            <MaterialIcon icon="upload" />
            <span>استيراد</span>
          </button>
          <Link href="/dashboard/products/create" className="btn btn-primary">
            <MaterialIcon icon="add_circle" />
            <span>إضافة منتج</span>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 card p-5">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-[240px] relative">
              <MaterialIcon icon="search" className="absolute right-3 top-1/2 -translate-y-1/2 text-outline" />
              <input type="text" placeholder="البحث حسب اسم المنتج أو SKU..." value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchProducts()}
                className="input pr-11 py-3 text-sm" />
            </div>
            <select value={filterCategory} onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }} className="select py-3 text-sm min-w-[140px]">
              <option value="">الفئة</option>
              {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
            </select>
            <select value={filterStatus} onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }} className="select py-3 text-sm min-w-[140px]">
              <option value="">الحالة</option>
              <option value="active">نشط</option>
              <option value="inactive">غير نشط</option>
              <option value="low">مخزون منخفض</option>
              <option value="out">غير متوفر</option>
            </select>
            <button onClick={fetchProducts} className="btn btn-secondary p-3">
              <MaterialIcon icon="filter_list" />
            </button>
          </div>
        </div>
        <div className="bg-primary/5 rounded-xl border border-primary/10 p-6 flex items-center gap-4">
          <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
            <MaterialIcon icon="warning" />
          </div>
          <div>
            <p className="text-xs text-on-surface-variant font-medium">تنبيه المخزون</p>
            <p className="text-2xl font-bold text-on-surface leading-none">{products.filter(p => p.stock <= p.minStockAlert).length} منتجاً</p>
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <div className="overflow-x-auto scrollbar-hide">
          <table className="w-full text-right border-collapse">
            <thead className="table-head">
              <tr>
                {selectedIds.length > 0 && (
                  <th className="w-10">
                    <input type="checkbox" className="checkbox" checked={selectedIds.length === products.length && products.length > 0} onChange={toggleSelectAll} />
                  </th>
                )}
                <th>المنتج</th>
                <th>الفئة</th>
                <th>السعر (تجزئة/جملة)</th>
                <th>المخزون</th>
                <th>الحالة</th>
                <th className="text-center">الإجراءات</th>
              </tr>
            </thead>
            <tbody className="table-body">
              {loading ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <tr key={i}>
                    {selectedIds.length > 0 && <td><div className="skeleton h-4 w-4 rounded" /></td>}
                    <td><div className="skeleton h-12 w-full rounded" /></td>
                    <td><div className="skeleton h-4 w-20 rounded" /></td>
                    <td><div className="skeleton h-8 w-24 rounded" /></td>
                    <td><div className="skeleton h-4 w-28 rounded" /></td>
                    <td><div className="skeleton h-6 w-16 rounded" /></td>
                    <td><div className="skeleton h-8 w-32 rounded" /></td>
                  </tr>
                ))
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={selectedIds.length > 0 ? 8 : 7}>
                    <div className="empty-state">
                      <div className="empty-state-icon">
                        <MaterialIcon icon="inventory_2" />
                      </div>
                      <div className="empty-state-text">لا توجد منتجات تطابق معايير البحث</div>
                      <button onClick={() => { setSearch(""); setFilterCategory(""); setFilterStatus(""); setPage(1); }} className="btn btn-sm btn-primary empty-state-action">
                        <MaterialIcon icon="restart_alt" />
                        <span>إعادة تعيين الفلاتر</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                products.map((row) => (
                  <tr key={row.id} className="hover:bg-surface-container-low/50 transition-colors group">
                    {selectedIds.length > 0 && (
                      <td>
                        <input type="checkbox" className="checkbox" checked={selectedIds.includes(row.id)} onChange={() => toggleSelect(row.id)} />
                      </td>
                    )}
                    <td>
                      <div className="flex items-center gap-4">
                        <DashboardImage src={row.imageUrl} className="w-14 h-14 rounded-lg shrink-0" />
                        <div>
                          <Link href={`/dashboard/products/${row.id}/edit`} className="font-bold text-on-surface group-hover:text-primary transition-colors">
                            {row.name}
                          </Link>
                          <p className="text-xs text-outline font-mono uppercase tracking-wider mt-1">{row.sku || row.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{row.category?.name || "-"}</span>
                    </td>
                    <td>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-on-surface">{row.price.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
                        {row.wholesalePrice && <span className="text-xs text-outline">{row.wholesalePrice.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>}
                      </div>
                    </td>
                    <td className="min-w-[140px]">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className={`font-bold ${row.stock <= row.minStockAlert ? 'text-tertiary' : 'text-on-surface'}`}>{row.stock} قطعة</span>
                          <span className="text-outline">{Math.min(100, row.minStockAlert > 0 ? Math.round((row.stock / row.minStockAlert) * 100) : 100)}%</span>
                        </div>
                        <div className="progress">
                          <div className={`progress-bar ${row.stock <= row.minStockAlert ? 'progress-bar-danger' : 'progress-bar-success'}`}
                            style={{ width: `${Math.min(100, row.minStockAlert > 0 ? (row.stock / row.minStockAlert) * 50 : 100)}%` }} />
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${row.isActive ? 'badge-success' : 'badge-danger'}`}>
                        {row.isActive ? 'نشط' : 'غير نشط'}
                      </span>
                    </td>
                    <td>
                      <div className="flex justify-center items-center gap-2">
                        <Link href={`/dashboard/products/${row.id}/edit`} className="w-8 h-8 rounded-lg flex items-center justify-center text-outline hover:text-primary hover:bg-primary/10 transition-all" title="تعديل">
                          <MaterialIcon icon="edit" className="text-[20px]" />
                        </Link>
                        <button onClick={() => setDeleteTarget(row)} className="w-8 h-8 rounded-lg flex items-center justify-center text-outline hover:text-tertiary hover:bg-tertiary/10 transition-all" title="حذف">
                          <MaterialIcon icon="delete" className="text-[20px]" />
                        </button>
                        <button onClick={async () => {
                          try {
                            const res = await authFetch(`/api/admin/products/${row.id}`);
                            const d = await res.json();
                            if (d.success) {
                              const p = d.data.product;
                              await authFetch("/api/admin/products", {
                                method: "POST",
                                body: JSON.stringify({
                                  name: `${p.name} (نسخة)`,
                                  slug: `${p.slug}-copy-${Date.now()}`,
                                  price: p.price, wholesalePrice: p.wholesalePrice, costPrice: p.costPrice,
                                  stock: p.stock, minStockAlert: p.minStockAlert, categoryId: p.categoryId,
                                  description: p.description, shortDescription: p.shortDescription,
                                  sku: p.sku ? `${p.sku}-copy` : null, barcode: p.barcode, imageUrl: p.imageUrl,
                                  isActive: false, isFeatured: false,
                                }),
                              });
                              fetchProducts();
                            }
                          } catch { addToast("فشل نسخ المنتج", "error"); }
                        }} className="w-8 h-8 rounded-lg flex items-center justify-center text-outline hover:text-on-surface hover:bg-surface-container-high transition-all" title="نسخ المنتج">
                          <MaterialIcon icon="content_copy" className="text-[20px]" />
                        </button>
                        <button onClick={() => toggleActive(row.id, row.isActive)} className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${row.isActive ? 'text-warning hover:bg-warning-light' : 'text-success hover:bg-success-light'}`} title={row.isActive ? "تعطيل" : "تفعيل"}>
                          <MaterialIcon icon={row.isActive ? "visibility_off" : "visibility"} className="text-[20px]" />
                        </button>
                        <button onClick={() => toggleFeatured(row.id, row.isFeatured)} className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${row.isFeatured ? 'text-warning hover:bg-warning-light' : 'text-outline hover:bg-surface-container-high'}`} title={row.isFeatured ? "إزالة من المميزة" : "إضافة للمميزة"}>
                          <MaterialIcon icon="star" className="text-[20px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="px-6 py-4 bg-surface-container-low/30 border-t border-outline-variant/40 flex items-center justify-between">
            <span className="text-sm text-on-surface-variant">عرض {products.length} من أصل {total.toLocaleString("ar-EG")} منتج</span>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="w-10 h-10 rounded-lg flex items-center justify-center border border-outline-variant hover:bg-surface-container transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                <MaterialIcon icon="chevron_right" />
              </button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let p: number;
                if (totalPages <= 5) p = i + 1;
                else if (page <= 3) p = i + 1;
                else if (page >= totalPages - 2) p = totalPages - 4 + i;
                else p = page - 2 + i;
                return (
                  <button key={p} onClick={() => setPage(p)} className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold ${page === p ? 'bg-primary text-on-primary' : 'border border-outline-variant hover:bg-surface-container transition-all'}`}>
                    {p.toLocaleString("ar-EG")}
                  </button>
                );
              })}
              <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="w-10 h-10 rounded-lg flex items-center justify-center border border-outline-variant hover:bg-surface-container transition-all disabled:opacity-30 disabled:cursor-not-allowed">
                <MaterialIcon icon="chevron_left" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showImport && (
        <div className="modal-overlay" onClick={() => setShowImport(false)}>
          <div className="modal max-w-lg" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">استيراد منتجات</h3>
              <button onClick={() => setShowImport(false)} className="btn btn-ghost btn-sm"><XIcon size={24} className="inline-block align-middle" /></button>
            </div>
            <div className="modal-body space-y-4">
              <p className="text-sm text-on-surface-variant">أضف منتجات متعددة مرة واحدة. كل منتج في سطر منفصل بالصيغة: الاسم، السعر، المخزون، رمز</p>
              <div className="form-group">
                <label className="form-label">التصنيف *</label>
                <select value={importCategory} onChange={(e) => setImportCategory(e.target.value)} className="select" required>
                  <option value="">اختر التصنيف</option>
                  {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">المنتجات *</label>
                <textarea value={importText} onChange={(e) => setImportText(e.target.value)} className="textarea" rows={8} placeholder={`مثال:\nمكرونة قلم, 15.50, 100\nسكر 1 كجم, 24.00, 200\nزيت طعام 1 لتر, 45.00, 80`} />
              </div>
              {importResult && (
                <div className={importResult.includes("فشل") ? "alert alert-error" : "alert alert-success"}>{importResult}</div>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowImport(false)} className="btn btn-secondary">إلغاء</button>
              <button onClick={async () => {
                if (!importCategory || !importText.trim()) return;
                setImporting(true);
                setImportResult(null);
                const lines = importText.trim().split("\n").filter(Boolean);
                const products = lines.map((line) => {
                  const parts = line.split(",").map((p) => p.trim());
                  return { name: parts[0], price: parts[1], stock: parts[2], sku: parts[3] || null };
                });
                try {
                  const res = await authFetch("/api/admin/products/import", {
                    method: "POST",
                    body: JSON.stringify({ products, categoryId: parseInt(importCategory) }),
                  });
                  const data = await res.json();
                  if (data.success) {
                    setImportResult(`تم استيراد ${data.data.created} منتج بنجاح`);
                    fetchProducts();
                  } else setImportResult(data.message || "فشل الاستيراد");
                } catch (e) {
                  console.error("Dashboard error:", e);
                  setImportResult("فشل الاستيراد");
                  addToast("فشل الاستيراد", "error");
                }
                setImporting(false);
              }} disabled={importing} className="btn btn-primary">
                {importing ? "جاري الاستيراد..." : `استيراد (${importText.trim().split("\n").filter(Boolean).length || 0} منتج)`}
              </button>
            </div>
          </div>
        </div>
      )}

      {showPriceModal && (
        <div className="modal-overlay" onClick={() => setShowPriceModal(false)}>
          <div className="modal max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">تعديل أسعار الجملة</h3>
              <button onClick={() => setShowPriceModal(false)} className="btn btn-ghost btn-sm"><XIcon size={24} className="inline-block align-middle" /></button>
            </div>
            <div className="modal-body space-y-4">
              <div className="form-group">
                <label className="form-label">نوع السعر</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="priceTarget" value="retail" checked={priceTarget === "retail"}
                      onChange={() => setPriceTarget("retail")} className="radio" />
                    <span className="text-sm">سعر البيع</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="priceTarget" value="wholesale" checked={priceTarget === "wholesale"}
                      onChange={() => setPriceTarget("wholesale")} className="radio" />
                    <span className="text-sm">سعر الجملة</span>
                  </label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">نوع التعديل</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="priceAdjustType" value="percent" checked={priceAdjustType === "percent"}
                      onChange={() => setPriceAdjustType("percent")} className="radio" />
                    <span className="text-sm">نسبة مئوية (%)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="priceAdjustType" value="fixed" checked={priceAdjustType === "fixed"}
                      onChange={() => setPriceAdjustType("fixed")} className="radio" />
                    <span className="text-sm">سعر ثابت (ج.م)</span>
                  </label>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">القيمة</label>
                <input type="number" value={priceAdjustValue}
                  onChange={(e) => setPriceAdjustValue(e.target.value)}
                  placeholder="مثال: 10 أو -5" className="input" step="any" />
              </div>
              <p className="text-xs" style={{ color: "var(--on-surface-variant)" }}>القيمة الموجبة تزيد السعر، السالبة تنقصه. مثال: 10+ تزيد 10%، -5 تنقص 5%</p>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowPriceModal(false)} className="btn btn-secondary">إلغاء</button>
              <button onClick={handleBulkPriceUpdate} className="btn btn-primary">تطبيق</button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmBatchAction !== null}
        title="تأكيد العملية"
        message={`هل أنت متأكد من ${confirmBatchAction === "activate" ? "تفعيل" : confirmBatchAction === "deactivate" ? "تعطيل" : confirmBatchAction === "delete" ? "حذف" : "تمييز"} ${selectedIds.length} منتج؟`}
        danger={confirmBatchAction === "delete"}
        onConfirm={async () => {
          if (confirmBatchAction) {
            await batchAction(confirmBatchAction);
            setConfirmBatchAction(null);
          }
        }}
        onCancel={() => setConfirmBatchAction(null)}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={deleteProduct}
        title="حذف المنتج"
        message={`هل أنت متأكد من حذف "${deleteTarget?.name}"؟ سيتم تعطيله ولن يظهر للعملاء.`}
      />
    </div>
  );
}
