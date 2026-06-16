import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";

const updateCartSchema = z.object({
  quantity: z.number().int().positive("الكمية يجب أن تكون أكبر من 0"),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { id } = await params;
    const itemId = parseInt(id);
    if (isNaN(itemId)) return errorResponse("معرّف العنصر غير صالح");

    const body = await request.json();
    const parsed = updateCartSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const { quantity } = parsed.data;

    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true, product: true },
    });

    if (!item || item.cart.userId !== user.id) {
      return notFoundResponse("العنصر غير موجود في السلة");
    }

    if (quantity > item.product.stock) {
      return errorResponse("الكمية المطلوبة غير متوفرة في المخزون", "INSUFFICIENT_STOCK");
    }

    await prisma.cartItem.update({
      where: { id: itemId },
      data: { quantity },
    });

    return successResponse(null, "تم تحديث السلة");
  } catch (error) {
    console.error("Cart update error:", error);
    return errorResponse("فشل تحديث السلة");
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
    const itemId = parseInt(id);

    const item = await prisma.cartItem.findUnique({
      where: { id: itemId },
      include: { cart: true },
    });

    if (!item || item.cart.userId !== user.id) {
      return notFoundResponse("Cart item not found");
    }

    await prisma.cartItem.delete({ where: { id: itemId } });

    return successResponse(null, "Item removed from cart");
  } catch (error) {
    console.error("Cart item delete error:", error);
    return errorResponse("Failed to remove cart item");
  }
}
