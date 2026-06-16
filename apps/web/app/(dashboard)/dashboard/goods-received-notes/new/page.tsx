"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { authFetch } from "@/lib/auth-client";

interface GRNItem {
  purchaseOrderItemId: number;
  productId: number;
  productName: string;
  quantity: number;
  remaining: number;
  quantityReceived: number;
  condition: string;
}

export default function NewGRNPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [selectedPoId, setSelectedPoId] = useState(searchParams.get("poId") || "");
  const [poData, setPoData] = useState<any>(null);
  const [items, setItems] = useState<GRNItem[]>([]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [poListLoading, setPoListLoading] = useState(true);

  useEffect(() => {
    setPoListLoading(true);
    authFetch("/api/purchase-orders?status=SENT&limit=200")
      .then((r) => r.json())
      .then((json) => { if (json.success) setPurchaseOrders(json.data.purchaseOrders); })
      .catch(() => {})
      .finally(() => setPoListLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedPoId) { setPoData(null); setItems([]); return; }
    setLoading(true);
    authFetch(`/api/purchase-orders/${selectedPoId}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.success) {
          setPoData(json.data);
          const grnItems: GRNItem[] = (json.data.items || []).map((i: any) => ({
            purchaseOrderItemId: i.id,
            productId: i.product.id,
            productName: i.product.name,
            quantity: i.quantity,
            remaining: i.quantity - (i.receivedQuantity || 0),
            quantityReceived: i.quantity - (i.receivedQuantity || 0),
            condition: "GOOD",
          }));
          setItems(grnItems);
        }
      })
      .catch(() => setError("فشل تحميل أمر الشراء"))
      .finally(() => setLoading(false));
  }, [selectedPoId]);

  const updateItem = (idx: number, field: string, value: string | number | boolean) => {
    const updated = [...items];
    (updated[idx] as unknown as Record<string, string | number | boolean>)[field] = value;
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPoId) { setError("يرجى اختيار أمر شراء"); return; }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authFetch("/api/goods-received-notes", {
        method: "POST",
        body: JSON.stringify({
          purchaseOrderId: parseInt(selectedPoId),
          branchId: poData?.branchId || null,
          notes: notes || null,
          items: items
            .filter((i) => i.quantityReceived > 0)
            .map((i) => ({
              purchaseOrderItemId: i.purchaseOrderItemId,
              productId: i.productId,
              quantityReceived: i.quantityReceived,
              condition: i.condition,
            })),
        }),
      });
      const json = await res.json();
      if (json.success) {
        router.push("/dashboard/goods-received-notes");
      } else {
        setError(json.message || "فشل تسجيل إذن الاستلام");
      }
    } catch {
      setError("فشل تسجيل إذن الاستلام");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6" dir="rtl">
      <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        → العودة
      </button>
      <h1 className="text-2xl font-bold mb-6">إذن استلام جديد</h1>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-6 max-w-4xl">
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-lg">اختيار أمر الشراء</h2>
          <div>
            <label className="block text-sm text-gray-600 mb-1">أمر الشراء *</label>
            {poListLoading ? (
              <div className="text-sm text-gray-400 py-2">جاري تحميل أوامر الشراء...</div>
            ) : (
              <select
                value={selectedPoId}
                onChange={(e) => setSelectedPoId(e.target.value)}
                className="w-full border rounded-lg px-3 py-2 text-sm"
                required
              >
                <option value="">اختر أمر شراء (حالة مرسل)</option>
                {purchaseOrders.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.orderNumber} - {po.vendor?.companyName}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {loading && <div className="text-center py-8 text-gray-500">جاري تحميل بيانات أمر الشراء...</div>}

        {poData && items.length > 0 && (
          <>
            <div className="bg-white rounded-xl border p-5">
              <h2 className="font-semibold text-lg mb-3">المنتجات المستلمة</h2>
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-right">
                    <th className="p-2 text-sm font-semibold text-gray-600">المنتج</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">الكمية المطلوبة</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">المستلم سابقاً</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">المتبقي</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">الكمية المستلمة</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, idx) => (
                    <tr key={item.purchaseOrderItemId} className="border-t border-gray-100">
                      <td className="p-2 text-sm">{item.productName}</td>
                      <td className="p-2 text-sm">{item.quantity}</td>
                      <td className="p-2 text-sm">{(poData?.items?.[idx]?.receivedQuantity) || 0}</td>
                      <td className="p-2 text-sm font-medium">{item.remaining}</td>
                      <td className="p-2">
                        <input
                          type="number"
                          min={0}
                          max={item.remaining}
                          value={item.quantityReceived}
                          onChange={(e) => updateItem(idx, "quantityReceived", parseInt(e.target.value) || 0)}
                          className="w-20 border rounded px-2 py-1 text-sm"
                        />
                      </td>
                      <td className="p-2">
                        <select
                          value={item.condition}
                          onChange={(e) => updateItem(idx, "condition", e.target.value)}
                          className="border rounded px-2 py-1 text-sm"
                        >
                          <option value="GOOD">سليم</option>
                          <option value="DAMAGED">تالف</option>
                          <option value="EXPIRED">منتهي الصلاحية</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bg-white rounded-xl border p-5">
              <label className="block text-sm text-gray-600 mb-1">ملاحظات</label>
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
            >
              {submitting ? "جاري..." : "تأكيد الاستلام"}
            </button>
          </>
        )}
      </form>
    </div>
  );
}
