import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, hashPassword } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";
import { z } from "zod";

const updateAgentSchema = z.object({
  name: z.string().min(2).optional(),
  phone: z.string().min(8).optional(),
  password: z.string().min(6).optional(),
  branchId: z.number().int().positive().optional().nullable(),
  isActive: z.boolean().optional(),
});

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.update")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const agentId = parseInt(id);
    const body = await request.json();
    const validation = updateAgentSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const agent = await prisma.user.findFirst({ where: { id: agentId, role: "DELIVERY_AGENT" } });
    if (!agent) return notFoundResponse("المندوب غير موجود");

    const data: Record<string, unknown> = {};
    if (validation.data.name) data.name = validation.data.name;
    if (validation.data.phone) data.phone = validation.data.phone;
    if (validation.data.password) data.password = await hashPassword(validation.data.password);
    if (validation.data.branchId !== undefined) data.branchId = validation.data.branchId;
    if (validation.data.isActive !== undefined) data.isActive = validation.data.isActive;

    const updated = await prisma.user.update({
      where: { id: agentId },
      data,
      select: { id: true, name: true, phone: true, email: true, role: true, isActive: true, branchId: true },
    });

    await createAuditLog("USER_UPDATED", "User", String(agentId), user.id, null, data);
    return successResponse({ agent: updated }, "تم تحديث المندوب");
  } catch (error) {
    console.error("Delivery agent update error:", error);
    return errorResponse("فشل تحديث المندوب");
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.update")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const agentId = parseInt(id);
    const body = await request.json();

    const agent = await prisma.user.findFirst({ where: { id: agentId, role: "DELIVERY_AGENT" } });
    if (!agent) return notFoundResponse("المندوب غير موجود");

    if (body.isActive !== undefined) {
      const updated = await prisma.user.update({
        where: { id: agentId },
        data: { isActive: body.isActive },
        select: { id: true, name: true, isActive: true },
      });

      await createAuditLog(
        body.isActive ? "USER_ACTIVATED" : "USER_DEACTIVATED",
        "User", String(agentId), user.id, null, { isActive: body.isActive }
      );

      return successResponse({ agent: updated }, body.isActive ? "تم تفعيل المندوب" : "تم إيقاف المندوب");
    }

    if (body.password) {
      const hashedPassword = await hashPassword(body.password);
      await prisma.user.update({ where: { id: agentId }, data: { password: hashedPassword } });
      return successResponse({}, "تم تغيير كلمة المرور");
    }

    return errorResponse("لا توجد بيانات للتحديث");
  } catch (error) {
    console.error("Delivery agent patch error:", error);
    return errorResponse("فشل تحديث المندوب");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.delete")) return unauthorizedResponse();

  try {
    const { id } = await params;
    const agentId = parseInt(id);

    const agent = await prisma.user.findFirst({ where: { id: agentId, role: "DELIVERY_AGENT" } });
    if (!agent) return notFoundResponse("المندوب غير موجود");

    await prisma.user.delete({ where: { id: agentId } });
    await createAuditLog("USER_DELETED", "User", String(agentId), user.id, null, { name: agent.name });

    return successResponse({}, "تم حذف المندوب");
  } catch (error) {
    console.error("Delivery agent delete error:", error);
    return errorResponse("فشل حذف المندوب");
  }
}
