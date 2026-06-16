import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

const STYLES = `
  :root { --primary: #c2652a; --on-surface: #2a221e; --on-surface-variant: #6b6460; --surface: #ffffff; --surface-dim: #faf5ee; --outline-variant: #e8e0d9; --on-surface-secondary: #4b4642; --warning-surface: #fff3e0; }
  body { font-family:system-ui,sans-serif; margin:0; padding:40px; color:var(--on-surface); background:var(--surface); }
  .invoice { max-width:800px; margin:0 auto; }
  .header { display:flex; justify-content:space-between; align-items:start; margin-bottom:40px; padding-bottom:20px; border-bottom:2px solid var(--primary); }
  .header h1 { font-size:24px; color:var(--primary); margin:0; }
  .header p { margin:4px 0; font-size:13px; color:var(--on-surface-variant); }
  .info { display:flex; justify-content:space-between; margin-bottom:30px; }
  .info div { flex:1; }
  .info h3 { font-size:14px; color:var(--primary); margin:0 0 8px 0; }
  .info p { font-size:13px; color:var(--on-surface-secondary); margin:3px 0; }
  table { width:100%; border-collapse:collapse; margin:20px 0; }
  th { background:var(--surface-dim); padding:12px 8px; text-align:right; font-size:13px; color:var(--on-surface-variant); border-bottom:2px solid var(--outline-variant); }
  td { padding:10px 8px; border-bottom:1px solid var(--outline-variant); font-size:13px; }
  .totals { margin-top:20px; text-align:left; }
  .totals div { display:flex; justify-content:flex-end; gap:20px; padding:6px 0; font-size:14px; }
  .totals .grand { border-top:2px solid var(--primary); padding-top:12px; font-size:18px; font-weight:bold; color:var(--primary); }
  .note { margin-top:20px; padding:12px; background:var(--warning-surface); border-right:4px solid var(--primary); border-radius:8px; font-size:13px; }
  @media print { body { padding:20px; } .no-print { display:none; } }
`;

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

const paymentMethodLabels: Record<string, string> = {
  CASH_ON_DELIVERY: "الدفع عند الاستلام",
  CARD: "بطاقة ائتمانية",
  WALLET: "محفظة إلكترونية",
  BANK_TRANSFER: "تحويل بنكي",
  CREDIT: "آجل",
};

export default async function PrintInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const order = await prisma.order.findUnique({
    where: { id: parseInt(id) },
    include: {
      items: { include: { product: { select: { name: true, sku: true } } } },
      user: { select: { name: true, phone: true, email: true } },
      branch: { select: { name: true, phone: true, address: true } },
      coupon: { select: { code: true, discountType: true, discountValue: true } },
      payments: true,
    },
  });
  if (!order) notFound();

  return (
    <html lang="ar" dir="rtl">
      <head>
        <meta charSet="utf-8" />
        <title>فاتورة #{order.orderNumber}</title>
        <style>{STYLES}</style>
      </head>
      <body>
        <div className="invoice">
          <div className="header">
            <div>
              <h1>سوق الزعيم</h1>
              <p>+20 123 456 789</p>
              <p>فاتورة #{order.orderNumber}</p>
            </div>
            <div style={{ textAlign: "left" }}>
              <p>التاريخ: {new Date(order.createdAt).toLocaleDateString("ar-EG")}</p>
              <p>الحالة: {statusLabels[order.status] || "غير معروف"}</p>
              <p>الدفع: {paymentMethodLabels[order.paymentMethod] || "غير معروف"}</p>
            </div>
          </div>
          <div className="info">
            <div>
              <h3>الفاتورة لـ</h3>
              <p style={{ fontWeight: "bold" }}>{order.user.name}</p>
              <p>{order.user.phone}</p>
              {order.user.email && <p>{order.user.email}</p>}
            </div>
            <div>
              <h3>الشحن لـ</h3>
              <p>{order.addressToShip}</p>
              {order.branch && <p style={{ color: "var(--primary)" }}>{order.branch.name}</p>}
            </div>
          </div>
          <table>
            <thead><tr><th>#</th><th>المنتج</th><th style={{ textAlign: "center" }}>الكمية</th><th style={{ textAlign: "right" }}>السعر</th><th style={{ textAlign: "right" }}>الإجمالي</th></tr></thead>
            <tbody>
              {order.items.map((item, i) => (
                <tr key={item.id}>
                  <td>{(i + 1).toLocaleString("ar-EG")}</td>
                  <td>{item.product.name}{item.product.sku ? ` (${item.product.sku})` : ""}</td>
                  <td style={{ textAlign: "center" }}>{item.quantity.toLocaleString("ar-EG")}</td>
                  <td style={{ textAlign: "right" }}>{item.price.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</td>
                  <td style={{ textAlign: "right" }}>{item.total.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="totals">
            <div><span>المجموع الفرعي</span><span>{order.subtotal.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
            {order.discountAmount > 0 && <div><span>الخصم {order.coupon ? `(${order.coupon.code})` : ""}</span><span style={{ color: "var(--primary)" }}>-{order.discountAmount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>}
            {order.taxAmount > 0 && <div><span>الضريبة</span><span>{order.taxAmount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>}
            <div><span>التوصيل</span><span>{order.deliveryFee.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
            <div className="grand"><span>الإجمالي</span><span>{order.totalAmount.toLocaleString("ar-EG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ج.م</span></div>
          </div>
          {order.customerNote && <div className="note"><strong>ملاحظة:</strong> {order.customerNote}</div>}
          <div className="no-print" style={{ textAlign: "center", marginTop: 30 }}>
            <button onClick={() => window.print()} style={{ padding: "10px 30px", background: "var(--primary)", color: "white", border: "none", borderRadius: 8, fontSize: 16, cursor: "pointer" }}>طباعة الفاتورة</button>
          </div>
        </div>
      </body>
    </html>
  );
}
