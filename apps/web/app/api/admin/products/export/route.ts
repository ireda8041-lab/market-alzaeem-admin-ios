import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { unauthorizedResponse, errorResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import * as XLSX from "xlsx";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get("format") || "xlsx";
    const categoryId = searchParams.get("categoryId");

    const where: Record<string, unknown> = {};
    if (categoryId) where.categoryId = parseInt(categoryId);

    const products = await prisma.product.findMany({
      where: where as never,
      include: { category: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });

    const rows = products.map((p) => ({
      "الاسم": p.name,
      "رمز": p.sku || "",
      "باركود": p.barcode || "",
      "سعر البيع": p.price,
      "سعر الجملة": p.wholesalePrice || 0,
      "سعر التكلفة": p.costPrice || 0,
      "المخزون": p.stock,
      "التصنيف": p.category?.name || "",
      "حالة": p.isActive ? "نشط" : "غير نشط",
      "مميز": p.isFeatured ? "نعم" : "لا",
      "تاريخ الإضافة": p.createdAt.toISOString().split("T")[0],
    }));

    if (format === "csv") {
      const headers = Object.keys(rows[0]);
      const csv = [
        headers.join(","),
        ...rows.map((r) =>
          headers.map((h) => {
            const str = String((r as any)[h] ?? "");
            return str.includes(",") || str.includes('"') ? `"${str.replace(/"/g, '""')}"` : str;
          }).join(",")
        ),
      ].join("\n");
      const buf = Buffer.from("\uFEFF" + csv, "utf-8");
      return new Response(buf, {
        headers: {
          "Content-Type": "text/csv;charset=utf-8",
          "Content-Disposition": `attachment; filename="products-export.csv"`,
        },
      });
    }

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "Products");
    const buf = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    return new Response(buf, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="products-export.xlsx"`,
      },
    });
  } catch (error) {
    console.error("Product export error:", error);
    return errorResponse("Failed to export products");
  }
}
