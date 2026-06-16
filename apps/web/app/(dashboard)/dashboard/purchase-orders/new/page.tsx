"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/auth-client";

interface LineItem {
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
}

export default function NewPurchaseOrderPage() {
  const router = useRouter();
  const [vendors, setVendors] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [vendorId, setVendorId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [expectedDate, setExpectedDate] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<LineItem[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [productResults, setProductResults] = useState<any[]>([]);
  const [showProductSearch, setShowProductSearch] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [vendorsLoading, setVendorsLoading] = useState(true);
  const [branchesLoading, setBranchesLoading] = useState(true);

  useEffect(() => {
    authFetch("/api/suppliers?limit=500")
      .then((r) => r.json())
      .then((json) => { if (json.success) setVendors(json.data.suppliers); })
      .catch(() => {})
      .finally(() => setVendorsLoading(false));
    authFetch("/api/branches")
      .then((r) => r.json())
      .then((json) => { if (json.success) setBranches(json.data.branches); })
      .catch(() => {})
      .finally(() => setBranchesLoading(false));
  }, []);

  useEffect(() => {
    if (!productSearch.trim()) { setProductResults([]); return; }
    const timer = setTimeout(() => {
      authFetch(`/api/products?search=${encodeURIComponent(productSearch)}&limit=10`)
        .then((r) => r.json())
        .then((json) => {
          if (json.success) setProductResults(json.data.products || []);
        })
        .catch(() => {});
    }, 300);
    return () => clearTimeout(timer);
  }, [productSearch]);

  const addItem = (product: any) => {
    if (items.some((i) => i.productId === product.id)) return;
    setItems([...items, { productId: product.id, productName: product.name, quantity: 1, unitPrice: product.price || 0 }]);
    setShowProductSearch(false);
    setProductSearch("");
  };

  const removeItem = (idx: number) => {
    setItems(items.filter((_, i) => i !== idx));
  };

  const updateItem = (idx: number, field: keyof LineItem, value: number) => {
    const updated = [...items];
    (updated[idx] as unknown as Record<string, string | number | boolean>)[field] = value;
    setItems(updated);
  };

  const total = items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendorId) { setError("يرجى اختيار المورد"); return; }
    if (items.length === 0) { setError("يرجى إضافة منتج واحد على الأقل"); return; }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authFetch("/api/purchase-orders", {
        method: "POST",
        body: JSON.stringify({
          vendorId: parseInt(vendorId),
          branchId: branchId ? parseInt(branchId) : null,
          expectedDate: expectedDate || null,
          notes: notes || null,
          items: items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitPrice: i.unitPrice })),
        }),
      });
      const json = await res.json();
      if (json.success) {
        router.push("/dashboard/purchase-orders");
      } else {
        setError(json.message || "فشل إنشاء أمر الشراء");
      }
    } catch {
      setError("فشل إنشاء أمر الشراء");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6" dir="rtl">
      <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        → العودة
      </button>
      <h1 className="text-2xl font-bold mb-6">إنشاء أمر شراء جديد</h1>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-lg">معلومات أمر الشراء</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">المورد *</label>
              {vendorsLoading ? (
                <div className="text-sm text-gray-400 py-2">جاري تحميل الموردين...</div>
              ) : (
                <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" required>
                  <option value="">اختر المورد</option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>{v.companyName}</option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">الفرع</label>
              {branchesLoading ? (
                <div className="text-sm text-gray-400 py-2">جاري تحميل الفروع...</div>
              ) : (
                <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                  <option value="">اختر الفرع</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">التاريخ المتوقع</label>
              <input type="date" value={expectedDate} onChange={(e) => setExpectedDate(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">ملاحظات</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />
          </div>
        </div>

        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold text-lg mb-3">المنتجات</h2>

          <div className="relative mb-4">
            <input
              type="text"
              value={productSearch}
              onChange={(e) => { setProductSearch(e.target.value); setShowProductSearch(true); }}
              onFocus={() => setShowProductSearch(true)}
              placeholder="ابحث عن منتج لإضافته..."
              className="w-full border rounded-lg px-3 py-2 text-sm"
            />
            {showProductSearch && productResults.length > 0 && (
              <div className="absolute top-full left-0 right-0 bg-white border rounded-lg mt-1 shadow-lg z-10 max-h-48 overflow-y-auto">
                {productResults.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addItem(p)}
                    className="w-full text-right px-3 py-2 text-sm hover:bg-gray-50 flex justify-between"
                  >
                    <span>{p.name}</span>
                    <span className="text-gray-400">{p.price?.toLocaleString("ar-EG")} ج.م</span>
                  </button>
                ))}
              </div>
            )}
            {showProductSearch && productSearch && productResults.length === 0 && (
              <div className="absolute top-full left-0 right-0 bg-white border rounded-lg mt-1 shadow-lg z-10 p-3 text-sm text-gray-400">
                لا توجد نتائج
              </div>
            )}
          </div>

          {items.length > 0 && (
            <table className="w-full border-collapse mb-4">
              <thead>
                <tr className="bg-gray-50 text-right">
                  <th className="p-2 text-sm font-semibold text-gray-600">المنتج</th>
                  <th className="p-2 text-sm font-semibold text-gray-600">الكمية</th>
                  <th className="p-2 text-sm font-semibold text-gray-600">سعر الوحدة</th>
                  <th className="p-2 text-sm font-semibold text-gray-600">الإجمالي</th>
                  <th className="p-2"></th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={idx} className="border-t border-gray-100">
                    <td className="p-2 text-sm">{item.productName}</td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, "quantity", parseInt(e.target.value) || 0)}
                        className="w-20 border rounded px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(idx, "unitPrice", parseFloat(e.target.value) || 0)}
                        className="w-24 border rounded px-2 py-1 text-sm"
                      />
                    </td>
                    <td className="p-2 text-sm">{(item.quantity * item.unitPrice).toLocaleString("ar-EG")} ج.م</td>
                    <td className="p-2">
                      <button type="button" onClick={() => removeItem(idx)} className="text-red-500 hover:text-red-700 text-sm">
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <div className="text-left text-lg font-bold">
            الإجمالي: {total.toLocaleString("ar-EG")} ج.م
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
        >
          {submitting ? "جاري..." : "إنشاء أمر الشراء"}
        </button>
      </form>
    </div>
  );
}
