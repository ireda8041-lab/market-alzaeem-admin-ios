import { OrderStatus, PaymentMethod } from "@prisma/client";

export function exportToCSV(data: Record<string, unknown>[], filename: string) {
  if (data.length === 0) return;

  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(","),
    ...data.map((row) =>
      headers
        .map((header) => {
          const val = row[header];
          if (val === null || val === undefined) return "";
          const str = String(val);
          return str.includes(",") || str.includes('"') || str.includes("\n")
            ? `"${str.replace(/"/g, '""')}"`
            : str;
        })
        .join(",")
    ),
  ];

  const blob = new Blob(["\uFEFF" + csvRows.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export function exportToExcel(headers: string[], rows: unknown[][], filename: string) {
  const xml = [
    '<?xml version="1.0"?>',
    '<?mso-application progid="Excel.Sheet"?>',
    '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"',
    ' xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">',
    '<Worksheet ss:Name="Sheet1"><Table>',
    '<Row>',
    headers.map(h => `<Cell><Data ss:Type="String">${h}</Data></Cell>`).join(""),
    '</Row>',
    ...rows.map(row =>
      `<Row>${row.map(cell => `<Cell><Data ss:Type="${typeof cell === 'number' ? 'Number' : 'String'}">${cell}</Data></Cell>`).join("")}</Row>`
    ),
    '</Table></Worksheet></Workbook>',
  ].join("\n");

  const blob = new Blob(["\uFEFF" + xml], { type: "application/vnd.ms-excel;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${filename}.xls`;
  link.click();
  URL.revokeObjectURL(url);
}

export function printInvoice(order: {
  orderNumber: string;
  createdAt: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  subtotal: number;
  discountAmount: number;
  deliveryFee: number;
  totalAmount: number;
  addressToShip: string;
  customerNote?: string | null;
  customerName: string;
  customerPhone: string;
  items: Array<{
    name: string;
    quantity: number;
    price: number;
    total: number;
  }>;
}) {
  const win = window.open("", "_blank", "width=800,height=600");
  if (!win) return;

  const html = `
    <!DOCTYPE html>
    <html dir="rtl">
    <head>
      <title>Invoice ${order.orderNumber}</title>
      <style>
        body { font-family: system-ui, sans-serif; padding: 40px; max-width: 800px; margin: auto; }
        .header { display: flex; justify-content: space-between; align-items: start; margin-bottom: 30px; }
        .header h1 { margin: 0; color: #059669; }
        .info { margin-bottom: 30px; }
        .info p { margin: 4px 0; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
        th, td { padding: 12px; text-align: right; border-bottom: 1px solid #e5e7eb; }
        th { background: #f9fafb; font-weight: 600; }
        .total-row td { font-weight: bold; font-size: 18px; }
        .footer { margin-top: 40px; text-align: center; color: #6b7280; font-size: 14px; }
        @media print { body { padding: 20px; } }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <h1>سوق الزعيم</h1>
          <p>فاتورة #${order.orderNumber}</p>
        </div>
        <div>
          <p>التاريخ: ${new Date(order.createdAt).toLocaleDateString("ar-EG")}</p>
          <p>الحالة: ${order.status}</p>
        </div>
      </div>
      <div class="info">
        <p><strong>العميل:</strong> ${order.customerName}</p>
        <p><strong>الجوال:</strong> ${order.customerPhone}</p>
        <p><strong>التوصيل:</strong> ${order.addressToShip}</p>
        <p><strong>الدفع:</strong> ${order.paymentMethod}</p>
        ${order.customerNote ? `<p><strong>ملاحظة:</strong> ${order.customerNote}</p>` : ""}
      </div>
      <table>
        <thead>
          <tr>
            <th>المنتج</th>
            <th>الكمية</th>
            <th>السعر</th>
            <th>المجموع</th>
          </tr>
        </thead>
        <tbody>
          ${order.items
            .map(
              (item) => `
            <tr>
              <td>${item.name}</td>
              <td>${item.quantity}</td>
               <td>${item.price.toFixed(2)} ج.م</td>
               <td>${item.total.toFixed(2)} ج.م</td>
            </tr>
          `
            )
            .join("")}
          <tr>
            <td colspan="3">المجموع الفرعي</td>
            <td>${order.subtotal.toFixed(2)} ج.م</td>
          </tr>
          ${order.discountAmount > 0 ? `
          <tr>
            <td colspan="3">الخصم</td>
            <td>-${order.discountAmount.toFixed(2)} ج.م</td>
          </tr>` : ""}
          <tr>
            <td colspan="3">رسوم التوصيل</td>
            <td>${order.deliveryFee.toFixed(2)} ج.م</td>
          </tr>
          <tr class="total-row">
            <td colspan="3">الإجمالي</td>
            <td>${order.totalAmount.toFixed(2)} ج.م</td>
          </tr>
        </tbody>
      </table>
      <div class="footer">
        <p>شكراً لاختيارك سوق الزعيم!</p>
        <p>للاستفسار: +20 123 456 789</p>
      </div>
      <script>window.print();</script>
    </body>
    </html>
  `;

  win.document.write(html);
  win.document.close();
}
