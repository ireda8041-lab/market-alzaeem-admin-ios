import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "vendors.view")) return unauthorizedResponse();

  const { id } = await params;
  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    const status = searchParams.get("status") || "";

    const where: any = { vendorId: parseInt(id) };
    if (status) where.status = status;

    const [commissions, total] = await Promise.all([
      prisma.commissionTransaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { orderNumber: true, totalAmount: true, createdAt: true } },
        },
      }),
      prisma.commissionTransaction.count({ where }),
    ]);

    return successResponse({ commissions, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("Commission fetch error:", error);
    return errorResponse("فشل تحميل العمولات");
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "vendors.update")) return unauthorizedResponse();

  const { id } = await params;
  try {
    const body = await request.json();
    const { commissionIds, status } = body;

    if (!commissionIds || !Array.isArray(commissionIds) || commissionIds.length === 0) {
      return errorResponse("يرجى تحديد العمولات المراد تحديثها");
    }

    const result = await prisma.commissionTransaction.updateMany({
      where: {
        id: { in: commissionIds },
        vendorId: parseInt(id),
      },
      data: { status: status || "PAID" },
    });

    return successResponse({ updatedCount: result.count }, "تم تحديث العمولات بنجاح");
  } catch (error) {
    console.error("Commission update error:", error);
    return errorResponse("فشل تحديث العمولات");
  }
}
