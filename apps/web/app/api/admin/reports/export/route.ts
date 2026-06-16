import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { unauthorizedResponse, errorResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import * as XLSX from "xlsx";

function buildWhere(searchParams: URLSearchParams) {
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const branchId = searchParams.get("branchId");
  const where: Record<string, unknown> = {};
  if (dateFrom || dateTo) {
    where.createdAt = {};
    if (dateFrom) (where.createdAt as Record<string, string>).gte = dateFrom;
    if (dateTo) (where.createdAt as Record<string, string>).lte = dateTo + "T23:59:59.999Z";
  }
  if (branchId) where.branchId = parseInt(branchId);
  return where;
}

function escapeCSV(val: unknown): string {
  const s = val == null ? "" : String(val);
  if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function toCSV(headers: string[], rows: string[][]): string {
  const BOM = "\uFEFF";
  const lines = [headers.join(","), ...rows.map(r => r.join(","))];
  return BOM + lines.join("\n");
}

function csvResponse(csv: string, filename: string) {
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv;charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.csv"`,
    },
  });
}

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "finance.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") || "xlsx";
    const reportType = searchParams.get("type") || "summary";
    const where = buildWhere(searchParams);

    if (format === "csv") {
      const summary = await prisma.order.aggregate({
        where: { ...where, status: { notIn: ["CANCELLED", "REJECTED"] } } as never,
        _sum: { totalAmount: true, discountAmount: true, deliveryFee: true, subtotal: true },
        _count: true,
      });

      const headers = ["المؤشر", "القيمة"];
      const rows = [
        ["إجمالي الإيرادات", String(summary._sum.totalAmount || 0)],
        ["إجمالي الطلبات", String(summary._count)],
        ["إجمالي الخصومات", String(summary._sum.discountAmount || 0)],
        ["إجمالي رسوم التوصيل", String(summary._sum.deliveryFee || 0)],
        ["إجمالي المبيعات", String(summary._sum.subtotal || 0)],
      ];

      if (reportType === "all" || reportType === "daily") {
        const daily = await prisma.$queryRawUnsafe(
          `SELECT DATE(o."createdAt") as date, COUNT(*)::int as orders, COALESCE(SUM(o."totalAmount"),0) as revenue
           FROM "Order" o WHERE o.status NOT IN ('CANCELLED','REJECTED')
           AND o."createdAt" >= NOW() - INTERVAL '30 days'
           GROUP BY DATE(o."createdAt") ORDER BY date ASC`
        ) as Array<{ date: string; orders: number; revenue: number }>;

        headers.push("التاريخ", "الطلبات", "الإيرادات");
        daily.forEach(d => {
          rows.push([d.date, String(d.orders), String(d.revenue)]);
        });
      }

      const csv = toCSV(headers, rows);
      return csvResponse(csv, `report-${reportType}-${searchParams.get("dateFrom") || "all"}`);
    }

    const wb = XLSX.utils.book_new();

    if (reportType === "summary" || reportType === "all") {
      const summary = await prisma.order.aggregate({
        where: { ...where, status: { notIn: ["CANCELLED", "REJECTED"] } } as never,
        _sum: { totalAmount: true, discountAmount: true, deliveryFee: true, subtotal: true },
        _count: true,
      });
      const ordersByStatus = await prisma.order.groupBy({ by: ["status"], _count: true, _sum: { totalAmount: true } });
      const paymentByMethod = await prisma.order.groupBy({ by: ["paymentMethod"], _count: true, _sum: { totalAmount: true } });

      const s1 = XLSX.utils.json_to_sheet([
        { Metric: "Total Revenue", Value: summary._sum.totalAmount || 0 },
        { Metric: "Total Orders", Value: summary._count },
        { Metric: "Total Discounts", Value: summary._sum.discountAmount || 0 },
        { Metric: "Total Delivery Fees", Value: summary._sum.deliveryFee || 0 },
      ]);
      XLSX.utils.book_append_sheet(wb, s1, "Summary");

      const s2 = XLSX.utils.json_to_sheet(ordersByStatus.map((s) => ({ Status: s.status, Count: s._count, Revenue: s._sum.totalAmount || 0 })));
      XLSX.utils.book_append_sheet(wb, s2, "Orders by Status");

      const s3 = XLSX.utils.json_to_sheet(paymentByMethod.map((p) => ({ Method: p.paymentMethod, Count: p._count, Revenue: p._sum.totalAmount || 0 })));
      XLSX.utils.book_append_sheet(wb, s3, "Payment Methods");
    }

    if (reportType === "daily" || reportType === "all") {
      const daily = await prisma.$queryRawUnsafe(
        `SELECT DATE(o."createdAt") as date, COUNT(*)::int as orders, COALESCE(SUM(o."totalAmount"),0) as revenue
         FROM "Order" o WHERE o.status NOT IN ('CANCELLED','REJECTED')
         AND o."createdAt" >= NOW() - INTERVAL '30 days'
         GROUP BY DATE(o."createdAt") ORDER BY date ASC`
      ) as Array<{ date: string; orders: number; revenue: number }>;
      const s4 = XLSX.utils.json_to_sheet(daily);
      XLSX.utils.book_append_sheet(wb, s4, "Daily Sales (30d)");
    }

    if (reportType === "top-products" || reportType === "all") {
      const top = await prisma.orderItem.groupBy({ by: ["productId"], _sum: { quantity: true, total: true }, orderBy: { _sum: { total: "desc" } }, take: 50 });
      const pIds = top.map((t) => t.productId);
      const products = await prisma.product.findMany({ where: { id: { in: pIds } }, select: { id: true, name: true, price: true } });
      const pMap = new Map(products.map((p) => [p.id, p]));
      const s5 = XLSX.utils.json_to_sheet(top.map((t) => ({ Product: pMap.get(t.productId)?.name || "Unknown", Quantity: t._sum.quantity, Revenue: t._sum.total })));
      XLSX.utils.book_append_sheet(wb, s5, "Top Products");
    }

    if (reportType === "branches" || reportType === "all") {
      const branches = await prisma.order.groupBy({ by: ["branchId"], where: { ...where, branchId: { not: null } } as never, _sum: { totalAmount: true, deliveryFee: true }, _count: true });
      const bIds = branches.map((b) => b.branchId!).filter(Boolean);
      const bNames = await prisma.branch.findMany({ where: { id: { in: bIds } }, select: { id: true, name: true } });
      const bMap = new Map(bNames.map((b) => [b.id, b.name]));
      const s6 = XLSX.utils.json_to_sheet(branches.map((b) => ({ Branch: bMap.get(b.branchId!) || "Unknown", Orders: b._count, Revenue: b._sum.totalAmount || 0, Fees: b._sum.deliveryFee || 0 })));
      XLSX.utils.book_append_sheet(wb, s6, "Branch Performance");
    }

    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });
    return new Response(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="report-${reportType}.xlsx"`,
      },
    });
  } catch (error) {
    console.error("Report export error:", error);
    return errorResponse("Failed to export report");
  }
}
