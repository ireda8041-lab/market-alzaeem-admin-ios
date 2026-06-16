import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

const createVariantSchema = z.object({
  name: z.string().min(1, "اسم المتغير مطلوب").max(200),
  sku: z.string().optional(),
  price: z.number().min(0).optional(),
  stock: z.number().int().min(0).default(0),
  sortOrder: z.number().int().min(0).default(0),
});

const updateVariantSchema = z.object({
  variantId: z.number().int().positive("معرّف المتغير مطلوب"),
  name: z.string().min(1).max(200).optional(),
  sku: z.string().optional(),
  price: z.number().min(0).optional(),
  stock: z.number().int().min(0).optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const deleteVariantSchema = z.object({
  variantId: z.number().int().positive("معرّف المتغير مطلوب"),
});

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.view")) return unauthorizedResponse();
  try {
    const { id } = await params;
    const productId = parseInt(id);
    if (isNaN(productId)) return errorResponse("معرّف المنتج غير صالح");
    const variants = await prisma.productVariant.findMany({ where: { productId }, orderBy: { sortOrder: "asc" } });
    return successResponse({ variants });
  } catch (error) { return errorResponse("فشل تحميل المتغيرات"); }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.update")) return unauthorizedResponse();
  try {
    const { id } = await params;
    const productId = parseInt(id);
    if (isNaN(productId)) return errorResponse("معرّف المنتج غير صالح");

    const body = await request.json();
    const parsed = createVariantSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const { name, sku, price, stock, sortOrder } = parsed.data;
    const variant = await prisma.productVariant.create({ data: { productId, name, sku, price: price || null, stock, sortOrder } });
    return successResponse({ variant }, "تم إنشاء المتغير", 201);
  } catch (error: any) {
    if (error?.code === "P2002") return errorResponse("رقم SKU موجود مسبقاً", "DUPLICATE_SKU", 409);
    return errorResponse("فشل إنشاء المتغير");
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.update")) return unauthorizedResponse();
  try {
    const body = await request.json();
    const parsed = updateVariantSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const { variantId, ...data } = parsed.data;
    const variant = await prisma.productVariant.update({ where: { id: variantId }, data });
    return successResponse({ variant }, "تم تحديث المتغير");
  } catch (error) { return errorResponse("فشل تحديث المتغير"); }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.update")) return unauthorizedResponse();
  try {
    const body = await request.json();
    const parsed = deleteVariantSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    await prisma.productVariant.delete({ where: { id: parsed.data.variantId } });
    return successResponse(null, "تم حذف المتغير");
  } catch (error) { return errorResponse("فشل حذف المتغير"); }
}
