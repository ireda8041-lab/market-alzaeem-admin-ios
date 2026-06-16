import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";

const updateAddressSchema = z.object({
  title: z.string().max(100).optional(),
  fullAddress: z.string().min(3, "العنوان يجب ألا يقل عن 3 أحرف").optional(),
  city: z.string().max(100).optional(),
  area: z.string().max(100).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  isDefault: z.boolean().optional(),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { id } = await params;
    const addressId = parseInt(id);
    if (isNaN(addressId)) return errorResponse("معرّف العنوان غير صالح");

    const body = await request.json();
    const parsed = updateAddressSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const address = await prisma.address.findUnique({ where: { id: addressId } });
    if (!address || address.userId !== user.id) return notFoundResponse("العنوان غير موجود");

    if (parsed.data.isDefault) {
      await prisma.address.updateMany({
        where: { userId: user.id },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.address.update({
      where: { id: addressId },
      data: parsed.data,
    });

    return successResponse({ address: updated }, "تم تحديث العنوان");
  } catch (error) {
    console.error("Address update error:", error);
    return errorResponse("فشل تحديث العنوان");
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { id } = await params;
    const addressId = parseInt(id);

    const address = await prisma.address.findUnique({ where: { id: addressId } });
    if (!address || address.userId !== user.id) return notFoundResponse("Address not found");

    await prisma.address.delete({ where: { id: addressId } });

    return successResponse(null, "Address deleted");
  } catch (error) {
    console.error("Address delete error:", error);
    return errorResponse("Failed to delete address");
  }
}
