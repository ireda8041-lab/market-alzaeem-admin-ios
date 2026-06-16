"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";

const STATUS_BADGES: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-800",
  PENDING_APPROVAL: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-blue-100 text-blue-800",
  SENT: "bg-purple-100 text-purple-800",
  PARTIALLY_RECEIVED: "bg-orange-100 text-orange-800",
  RECEIVED: "bg-green-100 text-green-800",
  CANCELLED: "bg-red-100 text-red-800",
};

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "مسودة",
  PENDING_APPROVAL: "بانتظار الموافقة",
  APPROVED: "تمت الموافقة",
  SENT: "تم الإرسال",
  PARTIALLY_RECEIVED: "مستلم جزئياً",
  RECEIVED: "مستلم",
  CANCELLED: "ملغي",
};

export default function PurchaseOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchOrder = useCallback(async () => {
    try {
      const res = await authFetch(`/api/purchase-orders/${params.id}`);
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'فشل تحميل بيانات أمر الشراء');
    } finally { setLoading(false); }
  }, [params.id]);

  useEffect(() => { fetchOrder(); }, [fetchOrder]);

  const handleAction = async (action: string) => {
    setProcessing(true);
    setError(null);
    try {
      const res = await authFetch(`/api/purchase-orders/${params.id}/${action}`, { method: "POST" });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        setError(json.message || "فشل العملية");
      }
    } catch {
      setError("فشل العملية");
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <div className="p-6 text-center text-gray-500">جاري التحميل...</div>;
  if (!data) return <div className="p-6 text-center text-red-500">لم يتم العثور على أمر الشراء</div>;

  const canRequestApproval = data.status === "DRAFT";
  const canApprove = data.status === "PENDING_APPROVAL";
  const canSend = data.status === "APPROVED";
  const canReceive = data.status === "SENT";

  return (
    <div className="p-6" dir="rtl">
      <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        → العودة
      </button>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{data.orderNumber}</h1>
          <p className="text-gray-500 text-sm mt-1">
            تم الإنشاء في {new Date(data.createdAt).toLocaleString("ar-EG")}
          </p>
        </div>
        <span className={`px-3 py-1.5 rounded-full text-sm font-medium ${STATUS_BADGES[data.status] || ""}`}>
          {STATUS_LABELS[data.status] || data.status}
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold text-lg mb-3">تفاصيل أمر الشراء</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">المورد:</span><span>{data.vendor?.companyName}</span></div>
              {data.branch && <div className="flex justify-between"><span className="text-gray-500">الفرع:</span><span>{data.branch.name}</span></div>}
              {data.orderedBy && <div className="flex justify-between"><span className="text-gray-500">تم الإنشاء بواسطة:</span><span>{data.orderedBy.name}</span></div>}
              {data.approvedBy && <div className="flex justify-between"><span className="text-gray-500">تمت الموافقة بواسطة:</span><span>{data.approvedBy.name}</span></div>}
              {data.expectedDate && <div className="flex justify-between"><span className="text-gray-500">التاريخ المتوقع:</span><span>{new Date(data.expectedDate).toLocaleDateString("ar-EG")}</span></div>}
              {data.notes && <div className="flex justify-between"><span className="text-gray-500">ملاحظات:</span><span>{data.notes}</span></div>}
              <div className="flex justify-between font-bold text-lg pt-2 border-t">
                <span className="text-gray-600">الإجمالي الكلي:</span>
                <span className="text-emerald-600">{data.totalAmount?.toLocaleString("ar-EG")} ج.م</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold text-lg mb-3">المنتجات</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-right">
                    <th className="p-2 text-sm font-semibold text-gray-600">المنتج</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">الكمية</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">سعر الوحدة</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">الإجمالي</th>
                    <th className="p-2 text-sm font-semibold text-gray-600">المستلم</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items?.map((item: any) => (
                    <tr key={item.id} className="border-t border-gray-100">
                      <td className="p-2 text-sm">{item.product?.name || "-"}</td>
                      <td className="p-2 text-sm">{item.quantity}</td>
                      <td className="p-2 text-sm">{item.unitPrice?.toLocaleString("ar-EG")} ج.م</td>
                      <td className="p-2 text-sm">{item.total?.toLocaleString("ar-EG")} ج.م</td>
                      <td className="p-2 text-sm">{item.receivedQuantity || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {data.goodsReceivedNotes?.length > 0 && (
            <div className="bg-white rounded-xl border p-5">
              <h2 className="font-semibold text-lg mb-3">إذونات الاستلام</h2>
              <div className="space-y-3">
                {data.goodsReceivedNotes.map((grn: any) => (
                  <Link
                    key={grn.id}
                    href={`/dashboard/goods-received-notes/${grn.id}`}
                    className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
                  >
                    <div>
                      <p className="font-medium text-sm">{grn.grnNumber}</p>
                      <p className="text-xs text-gray-500">{new Date(grn.createdAt).toLocaleDateString("ar-EG")}</p>
                    </div>
                    <span className="text-xs text-gray-400">{grn.items?.length || 0} منتجات</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {canRequestApproval && (
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-semibold mb-3">الإجراءات</h3>
              <button
                onClick={() => handleAction("submit")}
                disabled={processing}
                className="w-full bg-yellow-600 text-white py-2 rounded-lg hover:bg-yellow-700 disabled:opacity-50 text-sm mb-2"
              >
                {processing ? "جاري..." : "طلب موافقة"}
              </button>
            </div>
          )}

          {canApprove && (
            <div className="bg-white rounded-xl border p-5 space-y-2">
              <h3 className="font-semibold text-green-600 mb-3">الموافقة على أمر الشراء</h3>
              <button
                onClick={() => handleAction("approve")}
                disabled={processing}
                className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
              >
                {processing ? "جاري..." : "موافقة"}
              </button>
            </div>
          )}

          {canSend && (
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-semibold mb-3">الإجراءات</h3>
              <button
                onClick={() => handleAction("send")}
                disabled={processing}
                className="w-full bg-purple-600 text-white py-2 rounded-lg hover:bg-purple-700 disabled:opacity-50 text-sm"
              >
                {processing ? "جاري..." : "إرسال للمورد"}
              </button>
            </div>
          )}

          {canReceive && (
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-semibold mb-3">استلام</h3>
              <Link
                href={`/dashboard/goods-received-notes/new?poId=${data.id}`}
                className="block w-full bg-emerald-600 text-white py-2 rounded-lg hover:bg-emerald-700 text-sm text-center"
              >
                تسجيل إذن استلام
              </Link>
            </div>
          )}

          {(data.status === "DRAFT" || data.status === "PENDING_APPROVAL" || data.status === "APPROVED" || data.status === "SENT") && (
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-semibold text-red-600 mb-3">إلغاء</h3>
              <button
                onClick={() => handleAction("cancel")}
                disabled={processing}
                className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm"
              >
                {processing ? "جاري..." : "إلغاء أمر الشراء"}
              </button>
            </div>
          )}

          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-3">ملخص</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">عدد المنتجات:</span><span>{data.items?.length || 0}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">إذونات الاستلام:</span><span>{data.goodsReceivedNotes?.length || 0}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
