import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { unauthorizedResponse, errorResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import * as XLSX from "xlsx";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "inventory.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const branchId = searchParams.get("branchId");

    const where: Record<string, unknown> = {};
    if (branchId) where.branchId = parseInt(branchId);

    const inventory = await prisma.inventoryItem.findMany({
      where: where as never,
      include: {
        product: { select: { name: true, sku: true, price: true, costPrice: true, isActive: true } },
        branch: { select: { name: true } },
      },
      orderBy: { product: { name: "asc" } },
    });

    const rows = inventory.map((i) => ({
      "Product": i.product?.name || "Unknown",
      "SKU": i.product?.sku || "-",
      "Branch": i.branch?.name || "N/A",
      "Quantity": i.quantity,
      "Reserved": i.reservedQty,
      "Available": i.quantity - i.reservedQty,
      "Price": i.product?.price || 0,
      "Cost Price": i.product?.costPrice || 0,
      "Stock Value": ((i.product?.costPrice || 0) * i.quantity).toFixed(2),
      "Status": i.product?.isActive ? "Active" : "Inactive",
    }));

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new Response(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="inventory-export.xlsx"`,
      },
    });
  } catch (error) {
    console.error("Inventory export error:", error);
    return errorResponse("Failed to export inventory");
  }
}
