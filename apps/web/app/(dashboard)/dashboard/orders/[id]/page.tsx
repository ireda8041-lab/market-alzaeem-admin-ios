"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import { printInvoice } from "@/lib/export";
import { authFetch } from "@/lib/auth-client";
import { useToast } from "@/components/ui/toast";
import ConfirmModal from "@/components/dashboard/ConfirmModal";
import { Skeleton } from "@/components/ui/shared";

const MaterialIcon = ({ icon, className = "" }: { icon: string; className?: string }) => (
  <span className={`material-symbols-outlined ${className}`} style={{ fontSize: "1.25rem", lineHeight: 1 }}>{icon}</span>
);

const statusColors: Record<string, string> = {
  PENDING: "badge-warning",
  ACCEPTED: "badge-info",
  PREPARING: "badge-info",
  READY: "badge-neutral",
  OUT_FOR_DELIVERY: "badge-info",
  DELIVERED: "badge-success",
  CANCELLED: "badge-danger",
  REJECTED: "badge-danger",
  RETURNED: "badge-warning",
};

const statusLabels: Record<string, string> = {
  PENDING: "قيد الانتظار",
  ACCEPTED: "مقبول",
  PREPARING: "قيد التحضير",
  READY: "جاهز",
  OUT_FOR_DELIVERY: "قيد التوصيل",
  DELIVERED: "تم التوصيل",
  CANCELLED: "ملغي",
  REJECTED: "مرفوض",
  RETURNED: "مرتجع",
};

const customerTypeLabels: Record<string, string> = {
  B2C: "تجزئة",
  B2B: "جملة",
};

const paymentMethodLabels: Record<string, string> = {
  CASH_ON_DELIVERY: "الدفع عند الاستلام",
  CARD: "بطاقة ائتمانية",
  WALLET: "محفظة إلكترونية",
  BANK_TRANSFER: "تحويل بنكي",
  CREDIT: "على المكشوف (آجل)",
};

export default function OrderDetailPage() {
  const params = useParams();
  const { addToast } = useToast();
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [adminNote, setAdminNote] = useState("");
  const [branches, setBranches] = useState<any[]>([]);
  const [deliveryAgents, setDeliveryAgents] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [transactionId, setTransactionId] = useState("");
  const [confirmRemoveItem, setConfirmRemoveItem] = useState<number | null>(null);
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [editQuantity, setEditQuantity] = useState(1);
  const [editPrice, setEditPrice] = useState(0);
  const [showAddItem, setShowAddItem] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    fetchOrder();
    authFetch("/api/admin/branches")
      .then((r) => r.json())
      .then((d) => { if (d.success) setBranches(d.data.branches); })
      .catch(() => { addToast("فشل تحميل الفروع", "error"); });
    authFetch("/api/admin/users?role=DELIVERY_AGENT&limit=100")
      .then((r) => r.json())
      .then((d) => { if (d.success) setDeliveryAgents(d.data.users || []); })
      .catch(() => { addToast("فشل تحميل المندوبين", "error"); });
  }, [params.id]);

  async function fetchOrder() {
    try {
      const res = await authFetch(`/api/admin/orders/${params.id}`);
      const data = await res.json();
      if (data.success) {
        setOrder(data.data.order);
        setAdminNote(data.data.order.adminNote || "");
        setSelectedBranchId(data.data.order.branchId?.toString() || "");
        setSelectedAgentId(data.data.order.deliveryAgentId?.toString() || "");
        setPaymentStatus(data.data.order.paymentStatus || "UNPAID");
      }
    } catch { addToast("فشل تحميل الطلب", "error"); }
    setLoading(false);
  }

  async function updateStatus(newStatus: string) {
    try {
      await authFetch(`/api/admin/orders/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: newStatus }),
      });
      fetchOrder();
    } catch { addToast("فشل تحديث الحالة", "error"); }
  }

  async function assignBranch() {
    if (!selectedBranchId) return;
    try {
      await authFetch(`/api/admin/orders/${params.id}/assign-branch`, {
        method: "PATCH",
        body: JSON.stringify({ branchId: parseInt(selectedBranchId) }),
      });
      fetchOrder();
    } catch { addToast("فشل تعيين الفرع", "error"); }
  }

  async function assignDelivery() {
    if (!selectedAgentId) return;
    try {
      await authFetch(`/api/admin/orders/${params.id}/assign-delivery`, {
        method: "PATCH",
        body: JSON.stringify({ deliveryAgentId: parseInt(selectedAgentId) }),
      });
      fetchOrder();
    } catch { addToast("فشل تعيين المندوب", "error"); }
  }

  async function updatePayment() {
    try {
      await authFetch(`/api/admin/orders/${params.id}/payment`, {
        method: "PATCH",
        body: JSON.stringify({ paymentStatus, transactionId: transactionId || undefined }),
      });
      fetchOrder();
    } catch { addToast("فشل تحديث الدفع", "error"); }
  }

  async function saveNote() {
    try {
      await authFetch(`/api/admin/orders/${params.id}`, {
        method: "PATCH",
        body: JSON.stringify({ adminNote }),
      });
      fetchOrder();
    } catch { addToast("فشل حفظ الملاحظة", "error"); }
  }

  async function updateItem(itemId: number) {
    try {
      await authFetch(`/api/admin/orders/${params.id}/items`, {
        method: "PATCH",
        body: JSON.stringify({ items: [{ id: itemId, quantity: editQuantity, price: editPrice }] }),
      });
      setEditingItemId(null);
      fetchOrder();
    } catch { addToast("فشل تحديث العنصر", "error"); }
  }

  async function removeItem(itemId: number) {
    try {
      await authFetch(`/api/admin/orders/${params.id}/items`, {
        method: "PATCH",
        body: JSON.stringify({ removeItemIds: [itemId] }),
      });
      fetchOrder();
    } catch { addToast("فشل حذف العنصر", "error"); }
  }

  const searchProducts = useCallback(async (q: string) => {
    if (q.length < 2) { setSearchResults([]); return; }
    setSearching(true);
    try {
      const res = await authFetch(`/api/admin/products?search=${encodeURIComponent(q)}&limit=10`);
      const d = await res.json();
      if (d.success) setSearchResults(d.data.products || []);
    } catch { addToast("فشل البحث عن المنتجات", "error"); }
    setSearching(false);
  }, []);

  useEffect(() => {
    const timeout = setTimeout(() => searchProducts(productSearch), 300);
    return () => clearTimeout(timeout);
  }, [productSearch, searchProducts]);

  async function addItem(productId: number, qty: number, price: number) {
    try {
      await authFetch(`/api/admin/orders/${params.id}/items`, {
        method: "PATCH",
        body: JSON.stringify({ newItems: [{ productId, quantity: qty, price }] }),
      });
      setShowAddItem(false);
      setProductSearch("");
      setSearchResults([]);
      fetchOrder();
    } catch { addToast("فشل إضافة المنتج", "error"); }
  }

  if (loading) return (
    <div className="space-y-6" dir="rtl">
      <div className="page-header">
        <div>
          <Skeleton className="h-7 w-48 mb-2" />
          <Skeleton className="h-4 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card p-6">
            <Skeleton className="h-6 w-32 mb-4" />
            {[1,2,3].map((i) => (
              <div key={i} className="flex items-center justify-between py-3 border-b border-outline-variant last:border-0">
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-4 w-20" />
              </div>
            ))}
            <div className="mt-4 pt-4 border-t border-outline-variant space-y-2">
              {[1,2,3].map((i) => (
                <div key={i} className="flex justify-between">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-16" />
                </div>
              ))}
            </div>
          </div>
          <div className="card p-6">
            <Skeleton className="h-6 w-24 mb-4" />
            {[1,2,3].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>
        </div>
        <div className="space-y-6">
          {[1,2,3,4,5,6].map((i) => (
            <div key={i} className="card p-6">
              <Skeleton className="h-5 w-20 mb-4" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
  if (!order) return <div className="empty-state p-12" dir="rtl">الطلب غير موجود</div>;

  return (
    <div className="space-y-6" dir="rtl">
      <div className="page-header">
        <div>
          <h2 className="page-title">طلب رقم {order.orderNumber}</h2>
          <p className="text-sm text-on-surface-variant">{new Date(order.createdAt).toLocaleString("ar-EG")}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => printInvoice({
            orderNumber: order.orderNumber,
            createdAt: order.createdAt,
            status: order.status,
            paymentMethod: order.paymentMethod,
            subtotal: order.subtotal,
            discountAmount: order.discountAmount,
            deliveryFee: order.deliveryFee,
            totalAmount: order.totalAmount,
            addressToShip: order.addressToShip,
            customerNote: order.customerNote,
            customerName: order.user?.name || "غير متوفر",
            customerPhone: order.user?.phone || "غير متوفر",
            items: (order.items || []).map((i: any) => ({
              name: i.product?.name || "منتج",
              quantity: i.quantity,
              price: i.price,
              total: i.total,
            })),
          })} className="btn btn-primary">
            <MaterialIcon icon="print" /> طباعة الفاتورة
          </button>
          <span className={`badge ${statusColors[order.status]}`}>{statusLabels[order.status] || "غير معروف"}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card">
            <div className="p-4 border-b border-outline-variant/40 flex items-center justify-between">
              <h3 className="font-bold text-lg">عناصر الطلب</h3>
              <button onClick={() => setShowAddItem(true)} className="btn btn-secondary btn-sm">
                <MaterialIcon icon="add" /> إضافة منتج
              </button>
            </div>
            <div className="p-4 space-y-3">
              {order.items?.map((item: any) => (
                <div key={item.id} className="flex items-center justify-between py-2 border-b border-outline-variant last:border-0">
                  {editingItemId === item.id ? (
                    <div className="flex items-center gap-2 w-full">
                      <p className="font-medium text-on-surface mb-1">{item.product?.name}</p>
                      <div className="flex gap-2">
                        <input type="number" min="1" value={editQuantity} onChange={(e) => setEditQuantity(parseInt(e.target.value) || 1)} className="input w-20 text-sm" />
                        <input type="number" step="0.01" min="0" value={editPrice} onChange={(e) => setEditPrice(parseFloat(e.target.value) || 0)} className="input w-24 text-sm" />
                        <button onClick={() => updateItem(item.id)} className="btn btn-primary btn-sm">حفظ</button>
                        <button onClick={() => setEditingItemId(null)} className="btn btn-ghost btn-sm">إلغاء</button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div>
                        <p className="font-medium text-on-surface">{item.product?.name}</p>
                        <p className="text-sm text-on-surface-variant">{item.quantity} x {item.price.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{item.total.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</p>
                        <button onClick={() => { setEditingItemId(item.id); setEditQuantity(item.quantity); setEditPrice(item.price); }} className="btn btn-ghost btn-sm">
                          <MaterialIcon icon="edit" />
                        </button>
                        <button onClick={() => removeItem(item.id)} className="btn btn-ghost btn-sm text-error">
                          <MaterialIcon icon="delete" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {showAddItem && (
              <div className="p-4 bg-surface-container-low border-t border-outline-variant/40">
                <h4 className="font-bold mb-2">إضافة منتج</h4>
                <input type="text" value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="ابحث عن منتج..." className="input mb-2" />
                {searching && <p className="text-sm text-on-surface-variant">جاري البحث...</p>}
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {searchResults.map((p: any) => (
                    <div key={p.id} className="flex items-center justify-between p-2 bg-surface-container-low rounded-lg border border-outline-variant">
                      <div>
                        <p className="text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-on-surface-variant">{p.price.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م (المخزون: {p.stock})</p>
                      </div>
                      <button onClick={() => addItem(p.id, 1, p.price)} className="btn btn-primary btn-sm">إضافة</button>
                    </div>
                  ))}
                  {productSearch.length >= 2 && searchResults.length === 0 && !searching && (
                    <p className="text-sm text-on-surface-variant">لا توجد نتائج</p>
                  )}
                </div>
                <button onClick={() => { setShowAddItem(false); setProductSearch(""); setSearchResults([]); }} className="btn btn-ghost btn-sm mt-2">إغلاق</button>
              </div>
            )}

            <div className="p-4 border-t border-outline-variant/40 space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">المجموع الفرعي</span>
                <span>{order.subtotal.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-on-surface-variant">الخصم</span>
                  <span className="text-success">-{order.discountAmount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-on-surface-variant">رسوم التوصيل</span>
                <span>{order.deliveryFee.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
              </div>
              <div className="flex justify-between text-lg font-bold pt-2 border-t border-outline-variant">
                <span>الإجمالي</span>
                <span>{order.totalAmount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">سجل الحالات</h3>
            </div>
            <div className="p-4 space-y-3">
              {order.statusHistory?.map((h: any) => (
                <div key={h.id} className="flex items-center gap-3">
                  <span className={`badge ${statusColors[h.status]}`}>{statusLabels[h.status] || h.status}</span>
                  <span className="text-sm text-on-surface-variant">{new Date(h.createdAt).toLocaleString("ar-EG")}</span>
                  {h.note && <span className="text-sm text-on-surface-variant">- {h.note}</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">العميل</h3>
            </div>
            <div className="p-4 space-y-2 text-sm">
              <p><span className="text-on-surface-variant">الاسم:</span> {order.user?.name}</p>
              <p><span className="text-on-surface-variant">الهاتف:</span> <a href={`tel:${order.user?.phone}`} className="text-success">{order.user?.phone}</a></p>
              <p><span className="text-on-surface-variant">النوع:</span> {customerTypeLabels[order.user?.customerType] || "غير معروف"}</p>
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">التوصيل</h3>
            </div>
            <div className="p-4 space-y-2 text-sm">
              <p><span className="text-on-surface-variant">العنوان:</span> {order.addressToShip}</p>
              <p><span className="text-on-surface-variant">الدفع:</span> {paymentMethodLabels[order.paymentMethod] || "غير معروف"}</p>
              <p><span className="text-on-surface-variant">الفرع:</span> {order.branch?.name || "غير محدد"}</p>
              {order.deliveryAgentId && <p><span className="text-on-surface-variant">المندوب:</span> {order.deliveryAgent?.name || "معين"}</p>}
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">تحديث الحالة</h3>
            </div>
            <div className="p-4">
              <select value={order.status} onChange={(e) => updateStatus(e.target.value)} className="input">
                {["PENDING", "ACCEPTED", "PREPARING", "READY", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "REJECTED", "RETURNED"].map((s) => (
                  <option key={s} value={s}>{statusLabels[s] || s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">تعيين الفرع</h3>
            </div>
            <div className="p-4 space-y-2">
              <select value={selectedBranchId} onChange={(e) => setSelectedBranchId(e.target.value)} className="input">
                <option value="">اختر الفرع...</option>
                {branches.map((b: any) => (<option key={b.id} value={b.id}>{b.name}</option>))}
              </select>
              <button onClick={assignBranch} className="btn btn-primary w-full">تعيين الفرع</button>
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">تعيين مندوب التوصيل</h3>
            </div>
            <div className="p-4 space-y-2">
              <select value={selectedAgentId} onChange={(e) => setSelectedAgentId(e.target.value)} className="input">
                <option value="">اختر المندوب...</option>
                {deliveryAgents.map((a: any) => (<option key={a.id} value={a.id}>{a.name} - {a.phone}</option>))}
              </select>
              <button onClick={assignDelivery} className="btn btn-primary w-full">تعيين التوصيل</button>
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">إدارة الدفع</h3>
            </div>
            <div className="p-4 space-y-2">
              <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)} className="input">
                <option value="UNPAID">غير مدفوع (معلق)</option>
                <option value="PAID">مدفوع</option>
                <option value="FAILED">فشل</option>
                <option value="REFUNDED">مسترجع</option>
                <option value="PARTIALLY_PAID">مدفوع جزئياً</option>
              </select>
              <input type="text" placeholder="رقم المعاملة (اختياري)" value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)} className="input" />
              <button onClick={updatePayment} className="btn btn-primary w-full">تحديث الدفع</button>
            </div>
          </div>

          <div className="card">
            <div className="p-4 border-b border-outline-variant/40">
              <h3 className="font-bold text-lg">ملاحظة المشرف</h3>
            </div>
            <div className="p-4 space-y-2">
              <textarea value={adminNote} onChange={(e) => setAdminNote(e.target.value)} className="input min-h-[80px]" rows={3} placeholder="أضف ملاحظة داخلية..." />
              <button onClick={saveNote} className="btn btn-secondary w-full">حفظ الملاحظة</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
