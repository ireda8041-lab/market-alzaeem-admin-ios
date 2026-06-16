"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";

export default function GRNDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGRN = useCallback(async () => {
    try {
      const res = await authFetch(`/api/goods-received-notes/${params.id}`);
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch {
      setError("فشل تحميل بيانات إذن الاستلام");
    } finally { setLoading(false); }
  }, [params.id]);

  useEffect(() => { fetchGRN(); }, [fetchGRN]);

  if (loading) return <div className="p-6 text-center text-gray-500">جاري التحميل...</div>;
  if (!data) return <div className="p-6 text-center text-red-500">لم يتم العثور على إذن الاستلام</div>;

  const conditionLabels: Record<string, string> = {
    GOOD: "سليم",
    DAMAGED: "تالف",
    EXPIRED: "منتهي الصلاحية",
  };

  const conditionColors: Record<string, string> = {
    GOOD: "bg-green-100 text-green-700",
    DAMAGED: "bg-red-100 text-red-700",
    EXPIRED: "bg-yellow-100 text-yellow-700",
  };

  return (
    <div className="p-6" dir="rtl">
      <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        → العودة
      </button>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{data.grnNumber}</h1>
          <p className="text-gray-500 text-sm mt-1">
            تم الإنشاء في {new Date(data.createdAt).toLocaleString("ar-EG")}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold text-lg mb-3">معلومات إذن الاستلام</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">أمر الشراء:</span>
                <Link href={`/dashboard/purchase-orders/${data.purchaseOrderId}`} className="text-emerald-600 font-mono">
                  {data.purchaseOrder?.orderNumber}
                </Link>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">المورد:</span>
                <span>{data.purchaseOrder?.vendor?.companyName || "-"}</span>
              </div>
              {data.receivedBy && (
                <div className="flex justify-between">
                  <span className="text-gray-500">تم الاستلام بواسطة:</span>
                  <span>{data.receivedBy.name}</span>
                </div>
              )}
              {data.branch && (
                <div className="flex justify-between">
                  <span className="text-gray-500">الفرع:</span>
                  <span>{data.branch.name}</span>
                </div>
              )}
              {data.notes && (
                <div className="flex justify-between">
                  <span className="text-gray-500">ملاحظات:</span>
                  <span>{data.notes}</span>
                </div>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold text-lg mb-3">المنتجات المستلمة</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-right">
                    <th className="p-2 text-sm font-semibold text-gray-600">المنتج</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">الكمية المستلمة</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">الحالة</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items?.map((item: any) => (
                    <tr key={item.id} className="border-t border-gray-100">
                      <td className="p-2 text-sm">{item.product?.name || "-"}</td>
                      <td className="p-2 text-sm">{item.quantityReceived}</td>
                      <td className="p-2">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${conditionColors[item.condition] || "bg-gray-100 text-gray-700"}`}>
                          {conditionLabels[item.condition] || item.condition}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-3">ملخص</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">عدد المنتجات:</span>
                <span>{data.items?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">إجمالي الكميات:</span>
                <span>{data.items?.reduce((s: number, i: any) => s + i.quantityReceived, 0) || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
