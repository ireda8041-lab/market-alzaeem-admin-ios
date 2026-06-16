import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "vendors.view")) return unauthorizedResponse();

  const { id } = await params;
  try {
    const vendor = await prisma.vendor.findUnique({
      where: { id: parseInt(id) },
      include: {
        branch: { select: { id: true, name: true } },
        _count: { select: { products: true, commissions: true } },
        products: {
          take: 20,
          orderBy: { createdAt: "desc" },
          include: { category: { select: { id: true, name: true } } },
        },
        commissions: {
          take: 50,
          orderBy: { createdAt: "desc" },
          include: { order: { select: { orderNumber: true, totalAmount: true, createdAt: true } } },
        },
      },
    });

    if (!vendor) return notFoundResponse("المورد غير موجود");

    // Calculate total sales from commission amounts
    const totalSales = vendor.commissions.reduce((sum, c) => sum + c.amount, 0);
    const pendingCommissions = vendor.commissions.filter(c => c.status === "PENDING").length;
    const totalCommissionsPaid = vendor.commissions
      .filter(c => c.status === "PAID")
      .reduce((sum, c) => sum + c.amount, 0);

    return successResponse({
      vendor,
      stats: {
        totalSales,
        pendingCommissions,
        totalCommissionsPaid,
        totalProducts: vendor._count.products,
        totalCommissionTransactions: vendor._count.commissions,
      },
    });
  } catch (error) {
    console.error("Vendor fetch error:", error);
    return errorResponse("فشل تحميل المورد");
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "vendors.update")) return unauthorizedResponse();

  const { id } = await params;
  try {
    const body = await request.json();
    const { companyName, contactName, phone, email, commissionPct, isActive, branchId } = body;

    const updateData: any = {};
    if (companyName !== undefined) updateData.companyName = companyName;
    if (contactName !== undefined) updateData.contactName = contactName;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (commissionPct !== undefined) updateData.commissionPct = commissionPct;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (branchId !== undefined) updateData.branchId = branchId;

    const vendor = await prisma.vendor.update({
      where: { id: parseInt(id) },
      data: updateData,
    });

    await createAuditLog("VENDOR_UPDATED", "Vendor", String(vendor.id), user.id, null, updateData);

    return successResponse({ vendor }, "تم تحديث المورد بنجاح");
  } catch (error) {
    console.error("Vendor update error:", error);
    return errorResponse("فشل تحديث المورد");
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "vendors.update")) return unauthorizedResponse();

  const { id } = await params;
  try {
    const vendor = await prisma.vendor.update({
      where: { id: parseInt(id) },
      data: { isActive: false },
    });

    await createAuditLog("VENDOR_DELETED", "Vendor", String(vendor.id), user.id, null, { isActive: false });

    return successResponse({ vendor }, "تم تعطيل المورد بنجاح");
  } catch (error) {
    console.error("Vendor delete error:", error);
    return errorResponse("فشل حذف المورد");
  }
}
