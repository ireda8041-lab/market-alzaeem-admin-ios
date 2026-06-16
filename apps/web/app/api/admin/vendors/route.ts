import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { vendorSchema } from "@/lib/validations";
import { createAuditLog } from "@/lib/audit";
import { hasPermission, isAdminRole } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !isAdminRole(user.role)) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;
    const search = searchParams.get("search") || "";
    const branchId = searchParams.get("branchId") ? parseInt(searchParams.get("branchId")!) : undefined;

    const where: any = {};
    if (search) {
      where.OR = [
        { companyName: { contains: search, mode: "insensitive" } },
        { contactName: { contains: search, mode: "insensitive" } },
        { phone: { contains: search } },
      ];
    }
    if (branchId) where.branchId = branchId;

    const [vendors, total] = await Promise.all([
      prisma.vendor.findMany({
        where,
        skip,
        take: limit,
        include: {
          branch: { select: { id: true, name: true } },
          _count: { select: { products: true, commissions: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.vendor.count({ where }),
    ]);

    return successResponse({ vendors, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("Vendors fetch error:", error);
    return errorResponse("فشل تحميل الموردين");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "vendors.create")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = vendorSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("خطأ في التحقق من البيانات", validation.error.issues);
    }

    const vendor = await prisma.vendor.create({ data: validation.data });
    await createAuditLog("VENDOR_CREATED", "Vendor", String(vendor.id), user.id, null, { companyName: vendor.companyName });

    return successResponse({ vendor }, "تم إنشاء المورد بنجاح", 201);
  } catch (error) {
    console.error("Vendor create error:", error);
    return errorResponse("فشل إنشاء المورد");
  }
}
