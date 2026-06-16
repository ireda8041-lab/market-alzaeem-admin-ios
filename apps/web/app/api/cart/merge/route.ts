import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const guestItems: { productId: number; quantity: number }[] = body.items || [];

    if (guestItems.length === 0) return successResponse({ merged: 0 });

    let cart = await prisma.cart.findUnique({ where: { userId: user.id }, include: { items: true } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId: user.id }, include: { items: true } });
    }

    let merged = 0;
    for (const guest of guestItems) {
      const existingItem = cart.items.find((i) => i.productId === guest.productId);
      if (existingItem) {
        await prisma.cartItem.update({
          where: { id: existingItem.id },
          data: { quantity: existingItem.quantity + guest.quantity },
        });
      } else {
        const product = await prisma.product.findUnique({
          where: { id: guest.productId },
          select: { id: true, isActive: true, stock: true },
        });
        if (!product || !product.isActive || product.stock <= 0) continue;
        await prisma.cartItem.create({
          data: { cartId: cart.id, productId: product.id, quantity: guest.quantity },
        });
      }
      merged++;
    }

    return successResponse({ merged });
  } catch (error) {
    return errorResponse("فشل دمج السلة");
  }
}
