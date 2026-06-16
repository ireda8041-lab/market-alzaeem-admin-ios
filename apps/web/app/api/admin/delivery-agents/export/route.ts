import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { unauthorizedResponse, errorResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.view")) return unauthorizedResponse();

  try {
    const agents = await prisma.user.findMany({
      where: { role: "DELIVERY_AGENT" },
      select: {
        id: true, name: true, phone: true, email: true, isActive: true,
        branch: { select: { name: true } },
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
    });

    const headers = ["الاسم", "الهاتف", "البريد", "الفرع", "الحالة", "تاريخ الإضافة"];
    const csv = [
      headers.join(","),
      ...agents.map((a) =>
        headers.map((h) => {
          const val = h === "الاسم" ? a.name : h === "الهاتف" ? a.phone || "" : h === "البريد" ? a.email || "" : h === "الفرع" ? a.branch?.name || "" : h === "الحالة" ? a.isActive ? "نشط" : "معطل" : a.createdAt.toISOString().split("T")[0];
          return val.includes(",") || val.includes('"') ? `"${val.replace(/"/g, '""')}"` : val;
        }).join(",")
      ),
    ].join("\n");

    const buf = Buffer.from("\uFEFF" + csv, "utf-8");
    return new Response(buf, {
      headers: {
        "Content-Type": "text/csv;charset=utf-8",
        "Content-Disposition": `attachment; filename="delivery-agents-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (error) {
    console.error("Delivery agents export error:", error);
    return errorResponse("Failed to export delivery agents");
  }
}