"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { authFetch } from "@/lib/auth-client";

export default function SupplierDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSupplier = useCallback(async () => {
    try {
      const res = await authFetch(`/api/suppliers/${params.id}`);
      const json = await res.json();
      if (json.success) setData(json.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "فشل تحميل بيانات المورد");
    } finally { setLoading(false); }
  }, [params.id]);

  useEffect(() => { fetchSupplier(); }, [fetchSupplier]);

  const startEditing = () => {
    setForm({
      companyName: data.companyName || "",
      contactName: data.contactName || "",
      phone: data.phone || "",
      email: data.email || "",
      address: data.address || "",
      taxId: data.taxId || "",
      paymentTerms: data.paymentTerms || "",
      notes: data.notes || "",
      commissionPct: String(data.commissionPct ?? "0"),
    });
    setEditing(true);
  };

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    try {
      const res = await authFetch(`/api/suppliers/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          companyName: form.companyName,
          contactName: form.contactName,
          phone: form.phone,
          email: form.email || null,
          address: form.address || null,
          taxId: form.taxId || null,
          paymentTerms: form.paymentTerms || null,
          notes: form.notes || null,
          commissionPct: parseFloat(form.commissionPct) || 0,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setData({ ...data, ...json.data });
        setEditing(false);
      } else {
        setError(json.message || "فشل حفظ التعديلات");
      }
    } catch {
      setError("فشل حفظ التعديلات");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    try {
      const res = await authFetch(`/api/suppliers/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !data.isActive }),
      });
      const json = await res.json();
      if (json.success) setData({ ...data, isActive: json.data.isActive });
    } catch {
      setError("فشل تغيير حالة المورد");
    }
  };

  if (loading) return <div className="p-6 text-center text-gray-500">جاري التحميل...</div>;
  if (!data) return <div className="p-6 text-center text-red-500">لم يتم العثور على المورد</div>;

  return (
    <div className="p-6" dir="rtl">
      <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        → العودة
      </button>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">{data.companyName}</h1>
          <p className="text-gray-500 text-sm mt-1">
            تمت الإضافة في {new Date(data.createdAt).toLocaleDateString("ar-EG")}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleActive}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              data.isActive
                ? "bg-green-100 text-green-700 hover:bg-green-200"
                : "bg-red-100 text-red-700 hover:bg-red-200"
            }`}
          >
            {data.isActive ? "نشط" : "غير نشط"} - تغيير
          </button>
          {!editing && (
            <button onClick={startEditing} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700">
              تعديل
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border p-5">
            <h2 className="font-semibold text-lg mb-3">معلومات المورد</h2>
            {editing ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-1">اسم الشركة</label>
                  <input type="text" value={form.companyName} onChange={(e) => updateField("companyName", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">جهة الاتصال</label>
                  <input type="text" value={form.contactName} onChange={(e) => updateField("contactName", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">الهاتف</label>
                  <input type="text" value={form.phone} onChange={(e) => updateField("phone", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">البريد الإلكتروني</label>
                  <input type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm text-gray-600 mb-1">العنوان</label>
                  <input type="text" value={form.address} onChange={(e) => updateField("address", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">الرقم الضريبي</label>
                  <input type="text" value={form.taxId} onChange={(e) => updateField("taxId", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">شروط الدفع</label>
                  <input type="text" value={form.paymentTerms} onChange={(e) => updateField("paymentTerms", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-1">نسبة العمولة (%)</label>
                  <input type="number" min="0" step="0.01" value={form.commissionPct} onChange={(e) => updateField("commissionPct", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-sm text-gray-600 mb-1">ملاحظات</label>
                  <textarea value={form.notes} onChange={(e) => updateField("notes", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />
                </div>
                <div className="md:col-span-2 flex gap-2">
                  <button onClick={handleSave} disabled={saving} className="bg-emerald-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-emerald-700 disabled:opacity-50">
                    {saving ? "جاري..." : "حفظ"}
                  </button>
                  <button onClick={() => setEditing(false)} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-200">
                    إلغاء
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-500">اسم الشركة:</span><span>{data.companyName}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">جهة الاتصال:</span><span>{data.contactName}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">الهاتف:</span><span className="font-mono">{data.phone}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">البريد الإلكتروني:</span><span>{data.email || "-"}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">العنوان:</span><span>{data.address || "-"}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">الرقم الضريبي:</span><span>{data.taxId || "-"}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">شروط الدفع:</span><span>{data.paymentTerms || "-"}</span></div>
                <div className="flex justify-between"><span className="text-gray-500">نسبة العمولة:</span><span>{data.commissionPct}%</span></div>
                {data.notes && <div className="flex justify-between"><span className="text-gray-500">ملاحظات:</span><span>{data.notes}</span></div>}
                {data.branch && <div className="flex justify-between"><span className="text-gray-500">الفرع:</span><span>{data.branch.name}</span></div>}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border p-5">
            <h3 className="font-semibold mb-3">ملخص</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">عدد المنتجات:</span>
                <span>{data._count?.products || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">أوامر الشراء:</span>
                <span>{data._count?.purchaseOrders || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
