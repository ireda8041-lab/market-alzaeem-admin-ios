import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.update")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const agentId = parseInt(id);
    const body = await request.json();
    const amount = parseFloat(body.amount) || 0;
    const note = body.note || "";

    const agent = await prisma.user.findFirst({ where: { id: agentId, role: "DELIVERY_AGENT" } });
    if (!agent) return notFoundResponse("المندوب غير موجود");

    await createAuditLog("BALANCE_SETTLED", "User", String(agentId), user.id, null, { amount, note });

    return successResponse({ settledAmount: amount }, "تم تسوية العهدة بنجاح");
  } catch (error) {
    console.error("Settlement error:", error);
    return errorResponse("فشل تسوية العهدة");
  }
}
