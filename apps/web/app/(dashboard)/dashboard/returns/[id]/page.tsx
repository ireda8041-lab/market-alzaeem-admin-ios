"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { authFetch } from "@/lib/auth-client";
import { DashboardImage } from "@/components/dashboard/DashboardImage";

const STATUS_BADGES: Record<string, string> = {
  PENDING: "bg-yellow-100 text-yellow-800",
  APPROVED: "bg-blue-100 text-blue-800",
  REJECTED: "bg-red-100 text-red-800",
  INSPECTING: "bg-purple-100 text-purple-800",
  REFUNDED: "bg-green-100 text-green-800",
  CLOSED: "bg-gray-100 text-gray-800",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "قيد الانتظار",
  APPROVED: "تمت الموافقة",
  REJECTED: "مرفوض",
  INSPECTING: "قيد الفحص",
  REFUNDED: "تم الاسترداد",
  CLOSED: "مغلق",
};

export default function ReturnDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<"approve" | "reject" | "refund" | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [refundAmount, setRefundAmount] = useState(0);
  const [refundMethod, setRefundMethod] = useState("WALLET");
  const [processing, setProcessing] = useState(false);

  const fetchReturn = useCallback(async () => {
    try {
      const res = await authFetch(`/api/returns/${params.id}`);
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch {} finally { setLoading(false); }
  }, [params.id]);

  useEffect(() => { fetchReturn(); }, [fetchReturn]);

  const handleAction = async (actionType: string) => {
    setProcessing(true);
    try {
      const body: Record<string, unknown> = {};
      if (adminNote) body.adminNote = adminNote;
      if (actionType === "approve" && refundAmount > 0) {
        body.refundAmount = refundAmount;
        body.refundMethod = refundMethod;
      }
      if (actionType === "reject") body.rejectionReason = adminNote;

      const res = await authFetch(`/api/returns/${params.id}/${actionType}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
        setAction(null);
        setAdminNote("");
      }
    } catch {} finally { setProcessing(false); }
  };

  if (loading) return <div className="p-6 text-center text-gray-500">جاري التحميل...</div>;
  if (!data) return <div className="p-6 text-center text-red-500">لم يتم العثور على طلب الإرجاع</div>;

  return (
    <div className="p-6" dir="rtl">
      <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        ← العودة
      </button>

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{data.returnNumber}</h1>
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
            <h2 className="font-semibold text-lg mb-3">تفاصيل طلب الإرجاع</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">رقم الطلب الأصلي:</span><span>{data.order?.orderNumber}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">قيمة الطلب:</span><span>{data.order?.totalAmount?.toLocaleString("ar-EG")} ج.م</span></div>
              <div className="flex justify-between"><span className="text-gray-500">العميل:</span><span>{data.user?.name} ({data.user?.phone})</span></div>
              <div className="flex justify-between"><span className="text-gray-500">سبب الإرجاع:</span><span>{data.reason}</span></div>
              {data.customerNote && <div className="flex justify-between"><span className="text-gray-500">ملاحظة العميل:</span><span>{data.customerNote}</span></div>}
              {data.adminNote && <div className="flex justify-between"><span className="text-gray-500">ملاحظة المسؤول:</span><span>{data.adminNote}</span></div>}
              {data.reviewedBy && <div className="flex justify-between"><span className="text-gray-500">تمت المراجعة بواسطة:</span><span>{data.reviewedBy.name}</span></div>}
              {data.refundAmount > 0 && <div className="flex justify-between"><span className="text-gray-500">مبلغ الاسترداد:</span><span className="font-semibold text-emerald-600">{data.refundAmount.toLocaleString("ar-EG")} ج.م</span></div>}
            </div>
          </div>

          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold text-lg mb-3">المنتجات المرتجعة</h2>
            <div className="space-y-3">
              {data.items?.map((item: any) => (
                <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                  {item.product?.imageUrl && (
                    <DashboardImage src={item.product.imageUrl} className="w-16 h-16 rounded-lg" />
                  )}
                  <div className="flex-1">
                    <p className="font-medium text-sm">{item.product?.name}</p>
                    <p className="text-xs text-gray-500">الكمية: {item.quantity} × {item.price} ج.م</p>
                    {item.reason && <p className="text-xs text-gray-400">السبب: {item.reason}</p>}
                  </div>
                  <span className="text-sm font-medium">{(item.quantity * item.price).toLocaleString("ar-EG")} ج.م</span>
                </div>
              ))}
            </div>
          </div>

          {data.images?.length > 0 && (
            <div className="bg-white rounded-xl border p-5">
              <h2 className="font-semibold text-lg mb-3">الصور المرفقة</h2>
              <div className="grid grid-cols-4 gap-2">
                {data.images.map((img: any) => (
                  <DashboardImage key={img.id} src={img.url} className="w-24 h-24 rounded-lg object-cover" icon="image" />
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          {data.status === "PENDING" && (
            <>
              <div className="bg-white rounded-xl border p-5">
                <h3 className="font-semibold mb-3">الموافقة على الإرجاع</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">مبلغ الاسترداد</label>
                    <input
                      type="number"
                      value={refundAmount}
                      onChange={(e) => setRefundAmount(Number(e.target.value))}
                      className="w-full border rounded-lg px-3 py-2 text-sm"
                      placeholder="مبلغ الاسترداد"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">طريقة الاسترداد</label>
                    <select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                      <option value="WALLET">المحفظة</option>
                      <option value="CASH">نقداً</option>
                      <option value="BANK_TRANSFER">تحويل بنكي</option>
                      <option value="ORIGINAL_PAYMENT">طريقة الدفع الأصلية</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">ملاحظة</label>
                    <textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />
                  </div>
                  <button
                    onClick={() => handleAction("approve")}
                    disabled={processing}
                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 text-sm"
                  >
                    {processing ? "جاري..." : "موافقة"}
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-xl border p-5">
                <h3 className="font-semibold text-red-600 mb-3">رفض الإرجاع</h3>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm text-gray-600 mb-1">سبب الرفض</label>
                    <textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />
                  </div>
                  <button
                    onClick={() => handleAction("reject")}
                    disabled={processing || !adminNote}
                    className="w-full bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 text-sm"
                  >
                    {processing ? "جاري..." : "رفض"}
                  </button>
                </div>
              </div>
            </>
          )}

          {data.status === "APPROVED" && (
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-semibold text-green-600 mb-3">استكمال الاسترداد</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">مبلغ الاسترداد</label>
                  <input type="number" value={refundAmount} onChange={(e) => setRefundAmount(Number(e.target.value))} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <button
                  onClick={() => handleAction("refund")}
                  disabled={processing}
                  className="w-full bg-emerald-600 text-white py-2 rounded-lg hover:bg-emerald-700 disabled:opacity-50 text-sm"
                >
                  {processing ? "جاري..." : "تأكيد الاسترداد"}
                </button>
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-3">ملخص</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">عدد المنتجات:</span><span>{data.items?.length || 0}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">الصور المرفقة:</span><span>{data.images?.length || 0}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
