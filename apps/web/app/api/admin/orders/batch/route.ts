import { NextRequest } from "next/server";
import { z } from "zod";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { hasPermission } from "@/lib/rbac";
import { successResponse, errorResponse, unauthorizedResponse, forbiddenResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";

const batchSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1, "يجب اختيار طلب واحد على الأقل"),
  status: z.nativeEnum(OrderStatus).optional(),
  paymentStatus: z.nativeEnum(PaymentStatus).optional(),
}).refine(data => data.status || data.paymentStatus, {
  message: "يجب تحديد status أو paymentStatus",
});

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();
  if (!hasPermission(user.role, "orders.update_status")) return forbiddenResponse();

  try {
    const body = await request.json();
    const parsed = batchSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const { ids, status, paymentStatus } = parsed.data;

    const data: Record<string, unknown> = {};
    if (status) data.status = status;
    if (paymentStatus) data.paymentStatus = paymentStatus;

    const result = await prisma.order.updateMany({
      where: { id: { in: ids } },
      data,
    });

    for (const id of ids) {
      await createAuditLog("ORDER_STATUS_CHANGED", "Order", String(id), user.id, { status: null }, { status: status || paymentStatus });
    }

    return successResponse({ updated: result.count }, `${result.count} طلب تم تحديثه`);
  } catch (error) {
    console.error("Batch orders error:", error);
    return errorResponse("حدث خطأ أثناء تحديث الطلبات");
  }
}