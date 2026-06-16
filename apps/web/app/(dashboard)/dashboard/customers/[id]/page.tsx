"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authFetch } from "@/lib/auth-client";
import { DataTable, StatusBadge } from "@/components/dashboard";
import { useToast } from "@/components/ui/toast";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

const txTypeLabels: Record<string, string> = {
  EARNED: "مكتسب",
  SPENT: "مستهلك",
  REFUNDED: "مسترجع",
  ADJUSTED: "تعديل إداري",
  CASHBACK: "كاش باك",
};

interface Customer {
  id: number; name: string; phone: string; email: string | null; role: string;
  customerType: "B2C" | "B2B"; isActive: boolean; isApprovedB2B: boolean;
  branch: { id: number; name: string } | null;
  b2bProfile: { companyName: string; creditLimit: number; currentCreditUsed: number; customDiscount: number; minOrderAmount: number } | null;
  addresses: { id: number; title: string | null; fullAddress: string; city: string | null; isDefault: boolean }[];
  _count: { orders: number };
  createdAt: string;
}

export default function CustomerDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { addToast } = useToast();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adminNote, setAdminNote] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [wallet, setWallet] = useState<any>(null);
  const [walletTxns, setWalletTxns] = useState<any[]>([]);
  const [walletPage, setWalletPage] = useState(1);
  const [walletTotal, setWalletTotal] = useState(0);
  const [walletLoading, setWalletLoading] = useState(false);

  async function fetchWallet() {
    setWalletLoading(true);
    try {
      const res = await authFetch(`/api/admin/wallet?userId=${id}&page=${walletPage}&limit=10`);
      const d = await res.json();
      if (d.success) { setWallet(d.data.wallet); setWalletTxns(d.data.transactions || []); setWalletTotal(d.data.total || 0); }
    } catch (e) { console.error("Dashboard error:", e); addToast("فشل تحميل المحفظة", "error"); setWalletTxns([]); }
    setWalletLoading(false);
  }

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const [userRes, ordersRes] = await Promise.all([
          authFetch(`/api/admin/users/${id}`),
          authFetch(`/api/admin/orders?userId=${id}&limit=20`),
        ]);
        const userData = await userRes.json();
        const ordersData = await ordersRes.json();
        if (userData.success) { setCustomer(userData.data.user || null); setAdminNote(userData.data.user.adminNote || ""); }
        if (ordersData.success) setOrders(ordersData.data.orders || []);
      } catch (err) { addToast("فشل تحميل بيانات العميل", "error"); }
      setLoading(false);
    }
    load();
  }, [id]);

  useEffect(() => { if (customer) fetchWallet(); }, [id, walletPage]);

  if (loading) return <div className="empty-state p-12" dir="rtl"><div className="spinner mx-auto mb-3"></div><p className="text-on-surface-variant">جاري التحميل...</p></div>;
  if (!customer) return <div className="empty-state p-12 text-error" dir="rtl">العميل غير موجود</div>;

  const totalSpent = orders.reduce((sum: number, o: any) => sum + (o.totalAmount || 0), 0);
  const creditUsed = customer.b2bProfile ? ((customer.b2bProfile.currentCreditUsed / customer.b2bProfile.creditLimit) * 100) : 0;

  return (
    <div className="space-y-6" dir="rtl">
      <button onClick={() => router.back()} className="btn btn-ghost btn-sm text-on-surface-variant mb-2">
        <MaterialIcon icon="arrow_forward" /> رجوع
      </button>

      <div className="card">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div className="avatar text-2xl">
                {customer.name.charAt(0)}
              </div>
              <div>
                <h2 className="text-xl font-bold text-on-surface">{customer.name}</h2>
                <p className="mt-0.5 flex items-center gap-2 text-on-surface-variant">
                  <MaterialIcon icon="phone" /> {customer.phone}
                  <a href={`tel:${customer.phone}`} className="text-primary hover:underline text-xs">اتصال</a>
                  <a href={`https://wa.me/${customer.phone.replace(/^\+?0+/, "2")}`} target="_blank" rel="noopener" className="text-primary hover:underline text-xs">واتساب</a>
                </p>
                {customer.email && <p className="text-sm text-on-surface-variant"><MaterialIcon icon="mail" /> {customer.email}</p>}
                <p className="text-xs mt-1 text-on-surface-variant">عضو منذ {new Date(customer.createdAt).toLocaleDateString("ar-EG")}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge status={customer.customerType === "B2B" ? "ACTIVE" : "INACTIVE"} label={customer.customerType === "B2B" ? "جملة" : "تجزئة"} />
              <StatusBadge status={customer.isActive ? "ACTIVE" : "INACTIVE"} label={customer.isActive ? "نشط" : "غير نشط"} />
              {customer.isApprovedB2B && <span className="badge badge-info">موافقة جملة</span>}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-4">
        <div className="stat-card">
          <p className="stat-value">{orders.length}</p>
          <p className="stat-label">إجمالي الطلبات</p>
        </div>
        <div className="stat-card">
          <p className="stat-value">{totalSpent.toLocaleString("ar-EG")} ج.م</p>
          <p className="stat-label">إجمالي الإنفاق</p>
        </div>
        <div className="stat-card">
          <p className="stat-value">{customer.branch?.name || "-"}</p>
          <p className="stat-label">الفرع</p>
        </div>
        <div className="stat-card">
          <p className="stat-value">{customer._count?.orders || 0}</p>
          <p className="stat-label">عدد الطلبات</p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {customer.b2bProfile && (
          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">ملف الجملة</h3>
            </div>
            <div className="p-4 space-y-3">
              <div className="flex justify-between py-2 border-b border-outline-variant"><span className="text-sm text-on-surface-variant">الشركة</span><span className="text-sm font-semibold">{customer.b2bProfile.companyName}</span></div>
              <div className="flex justify-between py-2 border-b border-outline-variant"><span className="text-sm text-on-surface-variant">حد الائتمان</span><span className="text-sm font-semibold">{customer.b2bProfile.creditLimit.toLocaleString("ar-EG")} ج.م</span></div>
              <div className="space-y-1">
                <div className="flex justify-between"><span className="text-sm text-on-surface-variant">المستخدم من الائتمان</span><span className="text-sm font-semibold">{customer.b2bProfile.currentCreditUsed.toLocaleString("ar-EG")} ج.م</span></div>
                <div className="progress">
                  <div className="progress-bar" style={{ width: `${Math.min(100, creditUsed)}%` }} />
                </div>
              </div>
              <div className="flex justify-between py-2 border-b border-outline-variant"><span className="text-sm text-on-surface-variant">الخصم المخصص</span><span className="text-sm font-semibold">{customer.b2bProfile.customDiscount}%</span></div>
              <div className="flex justify-between py-2"><span className="text-sm text-on-surface-variant">الحد الأدنى للطلب</span><span className="text-sm font-semibold">{customer.b2bProfile.minOrderAmount.toLocaleString("ar-EG")} ج.م</span></div>
            </div>
          </div>
        )}

        {customer.addresses && customer.addresses.length > 0 && (
          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">العناوين</h3>
            </div>
            <div className="p-4 space-y-2">
              {customer.addresses.map((addr) => (
                <div key={addr.id} className="bg-surface-container-low rounded-xl p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-semibold text-on-surface">{addr.title || "عنوان رئيسي"}</span>
                    {addr.isDefault && <span className="badge badge-primary">افتراضي</span>}
                  </div>
                  <p className="text-sm text-on-surface-variant">{addr.fullAddress}</p>
                  {addr.city && <p className="text-xs text-on-surface-variant">{addr.city}</p>}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {wallet && (
        <div className="card">
          <div className="p-4 border-b border-outline-variant/40">
            <h3 className="font-bold text-lg">المحفظة</h3>
          </div>
          <div className="p-4">
            <div className="flex gap-4 mb-4">
              <div className="stat-card flex-1">
                <p className="stat-value text-lg">{wallet.balance?.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</p>
                <p className="stat-label">الرصيد</p>
              </div>
              <div className="stat-card flex-1">
                <p className="stat-value text-lg">{wallet.points || 0}</p>
                <p className="stat-label">النقاط</p>
              </div>
            </div>
            {walletTxns.length > 0 && (
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {walletTxns.map((tx: any) => (
                  <div key={tx.id} className="flex items-center justify-between py-1.5 border-b border-outline-variant text-sm">
                    <div>
                      <span className={tx.amount > 0 ? "text-primary" : "text-error"}>{tx.amount > 0 ? "+" : ""}{tx.amount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
                      <span className="text-xs mr-2 text-on-surface-variant">{txTypeLabels[tx.type] || tx.type}</span>
                    </div>
                    <span className="text-xs text-on-surface-variant">{new Date(tx.createdAt).toLocaleDateString("ar-EG")}</span>
                  </div>
                ))}
              </div>
            )}
            {walletLoading && <p className="text-xs mt-2 text-on-surface-variant">جاري التحميل...</p>}
          </div>
        </div>
      )}

      <div className="card">
        <div className="p-4 border-b border-outline-variant/40">
          <h3 className="font-bold text-lg">ملاحظة المشرف</h3>
        </div>
        <div className="p-4 space-y-2">
          <textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} className="input min-h-[80px]" rows={3} placeholder="أضف ملاحظة داخلية عن العميل..." />
          <button onClick={async () => { setSavingNote(true); try { await authFetch(`/api/admin/users/${id}`, { method: "PATCH", body: JSON.stringify({ adminNote }) }); addToast("تم الحفظ", "success"); } catch { addToast("فشل الحفظ", "error"); } setSavingNote(false); }} disabled={savingNote} className="btn btn-secondary">
            {savingNote ? "جاري الحفظ..." : "حفظ الملاحظة"}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="font-bold text-lg text-on-surface">الطلبات الأخيرة</h3>
        {orders.length === 0 ? (
          <div className="empty-state p-8">لا توجد طلبات بعد</div>
        ) : (
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>رقم الطلب</th><th>التاريخ</th><th>الحالة</th><th>الدفع</th><th>الإجمالي</th><th>الفرع</th><th>إجراءات</th></tr>
                </thead>
                <tbody>
                  {orders.map((o: any) => (
                    <tr key={o.id}>
                      <td className="font-medium text-sm">{o.orderNumber}</td>
                      <td className="text-sm text-on-surface-variant">{new Date(o.createdAt).toLocaleDateString("ar-EG")}</td>
                      <td><StatusBadge status={o.status} /></td>
                      <td className="text-sm">{o.paymentStatus === "PAID" ? "مدفوع" : "غير مدفوع"}</td>
                      <td className="font-medium text-sm">{o.totalAmount?.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</td>
                      <td className="text-sm text-on-surface-variant">{o.branch?.name || "-"}</td>
                      <td><Link href={`/dashboard/orders/${o.id}`} className="btn btn-ghost btn-sm">عرض</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
