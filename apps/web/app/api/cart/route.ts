import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { cartItemSchema } from "@/lib/validations";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    let cart = await prisma.cart.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true, name: true, slug: true, price: true,
                wholesalePrice: true, imageUrl: true, stock: true,
                isActive: true,
              },
            },
          },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: user.id },
        include: {
          items: {
            include: {
              product: {
                select: {
                  id: true, name: true, slug: true, price: true,
                  wholesalePrice: true, imageUrl: true, stock: true,
                  isActive: true,
                },
              },
            },
          },
        },
      });
    }

    const warnings: string[] = [];
    const removedItems: Array<{ productName: string; reason: string }> = [];

    const validItems = cart.items.filter((item) => {
      if (!item.product.isActive) {
        removedItems.push({ productName: item.product.name, reason: "Product no longer available" });
        return false;
      }
      return true;
    });

    for (const item of validItems) {
      if (item.product.stock === 0) {
        warnings.push(`${item.product.name} is out of stock`);
      } else if (item.quantity > item.product.stock) {
        warnings.push(`${item.product.name} — requested ${item.quantity} but only ${item.product.stock} available`);
      }
    }

    const subtotal = validItems.reduce((sum, item) => {
      const price = user.customerType === "B2B" && user.isApprovedB2B && item.product.wholesalePrice
        ? item.product.wholesalePrice
        : item.product.price;
      return sum + price * item.quantity;
    }, 0);

    return successResponse({
      cart: { ...cart, items: validItems },
      subtotal,
      itemCount: validItems.reduce((sum, i) => sum + i.quantity, 0),
      warnings: warnings.length > 0 ? warnings : undefined,
      removedItems: removedItems.length > 0 ? removedItems : undefined,
    });
  } catch (error) {
    console.error("Cart fetch error:", error);
    return errorResponse("Failed to fetch cart");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (cart) {
      await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    }
    return successResponse(null, "Cart cleared");
  } catch (error) {
    console.error("Cart clear error:", error);
    return errorResponse("Failed to clear cart");
  }
}
