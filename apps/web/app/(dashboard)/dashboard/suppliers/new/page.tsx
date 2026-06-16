"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { authFetch } from "@/lib/auth-client";

export default function NewSupplierPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<any[]>([]);
  const [form, setForm] = useState({
    companyName: "",
    contactName: "",
    phone: "",
    email: "",
    address: "",
    taxId: "",
    paymentTerms: "",
    notes: "",
    commissionPct: "0",
    branchId: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [branchesLoading, setBranchesLoading] = useState(true);

  useEffect(() => {
    authFetch("/api/branches")
      .then((r) => r.json())
      .then((json) => { if (json.success) setBranches(json.data.branches); })
      .catch(() => {})
      .finally(() => setBranchesLoading(false));
  }, []);

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName || !form.contactName || !form.phone) {
      setError("يرجى ملء الحقول المطلوبة");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await authFetch("/api/suppliers", {
        method: "POST",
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
          branchId: form.branchId ? parseInt(form.branchId) : null,
        }),
      });
      const json = await res.json();
      if (json.success) {
        router.push("/dashboard/suppliers");
      } else {
        setError(json.message || "فشل إضافة المورد");
      }
    } catch {
      setError("فشل إضافة المورد");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6" dir="rtl">
      <button onClick={() => router.back()} className="text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1">
        → العودة
      </button>
      <h1 className="text-2xl font-bold mb-6">إضافة مورد جديد</h1>

      {error && <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>}

      <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl">
        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-lg">المعلومات الأساسية</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">اسم الشركة *</label>
              <input type="text" value={form.companyName} onChange={(e) => updateField("companyName", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" required />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">جهة الاتصال *</label>
              <input type="text" value={form.contactName} onChange={(e) => updateField("contactName", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" required />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">رقم الهاتف *</label>
              <input type="text" value={form.phone} onChange={(e) => updateField("phone", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" required />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">البريد الإلكتروني</label>
              <input type="email" value={form.email} onChange={(e) => updateField("email", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm text-gray-600 mb-1">العنوان</label>
              <input type="text" value={form.address} onChange={(e) => updateField("address", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border p-5 space-y-4">
          <h2 className="font-semibold text-lg">معلومات إضافية</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">الرقم الضريبي</label>
              <input type="text" value={form.taxId} onChange={(e) => updateField("taxId", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">شروط الدفع</label>
              <input type="text" value={form.paymentTerms} onChange={(e) => updateField("paymentTerms", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" placeholder="مثلاً: 30 يوماً" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">نسبة العمولة (%)</label>
              <input type="number" min="0" step="0.01" value={form.commissionPct} onChange={(e) => updateField("commissionPct", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">الفرع</label>
              {branchesLoading ? (
                <div className="text-sm text-gray-400 py-2">جاري تحميل الفروع...</div>
              ) : (
                <select value={form.branchId} onChange={(e) => updateField("branchId", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm">
                  <option value="">اختر الفرع</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">ملاحظات</label>
            <textarea value={form.notes} onChange={(e) => updateField("notes", e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm" rows={2} />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="bg-emerald-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-emerald-700 disabled:opacity-50"
        >
          {submitting ? "جاري..." : "إضافة مورد"}
        </button>
      </form>
    </div>
  );
}
