import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { unauthorizedResponse, errorResponse } from "@/lib/api-response";
import { ORDER_ACTION_ROLES } from "@/lib/rbac";
import * as XLSX from "xlsx";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !ORDER_ACTION_ROLES.includes(user.role as never)) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const dateFrom = searchParams.get("dateFrom");
    const dateTo = searchParams.get("dateTo");
    const format = searchParams.get("format") || "xlsx";

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) (where.createdAt as Record<string, string>).gte = dateFrom;
      if (dateTo) (where.createdAt as Record<string, string>).lte = dateTo + "T23:59:59.999Z";
    }
    if (user.branchId && !["SUPER_ADMIN", "ADMIN"].includes(user.role)) {
      where.branchId = user.branchId;
    }

    const orders = await prisma.order.findMany({
      where: where as never,
      include: {
        user: { select: { name: true, phone: true, customerType: true } },
        branch: { select: { name: true } },
        items: { include: { product: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });

    const rows = orders.map((o) => ({
      "Order #": o.orderNumber,
      "Customer": o.user?.name || "N/A",
      "Phone": o.user?.phone || "N/A",
      "Type": o.user?.customerType || "B2C",
      "Items": o.items.map((i) => `${i.product?.name || "Unknown"} x${i.quantity}`).join("; "),
      "Subtotal": o.subtotal,
      "Discount": o.discountAmount,
      "Delivery Fee": o.deliveryFee,
      "Total": o.totalAmount,
      "Status": o.status,
      "Payment Method": o.paymentMethod,
      "Payment Status": o.paymentStatus,
      "Branch": o.branch?.name || "N/A",
      "Date": o.createdAt.toISOString().split("T")[0],
    }));

    if (format === "csv") {
      const csv = [
        Object.keys(rows[0]).join(","),
        ...rows.map((r) =>
          Object.values(r).map((v) => {
            const str = String(v ?? "");
            return str.includes(",") || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
          }).join(",")
        ),
      ].join("\n");
      const buf = Buffer.from("\uFEFF" + csv, "utf-8");
      return new Response(buf, {
        headers: {
          "Content-Type": "text/csv;charset=utf-8",
          "Content-Disposition": `attachment; filename="orders-export.csv"`,
        },
      });
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "Orders");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new Response(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="orders-export.xlsx"`,
      },
    });
  } catch (error) {
    console.error("Order export error:", error);
    return errorResponse("Failed to export orders");
  }
}
