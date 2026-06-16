import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, notFoundResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { ORDER_ACTION_ROLES } from "@/lib/rbac";

const itemUpdateSchema = z.object({
  id: z.number().int().positive(),
  quantity: z.number().int().positive("الكمية يجب أن تكون أكبر من 0").optional(),
  price: z.number().min(0, "السعر لا يمكن أن يكون سالباً").optional(),
});

const newItemSchema = z.object({
  productId: z.number().int().positive(),
  quantity: z.number().int().positive("الكمية يجب أن تكون أكبر من 0"),
  price: z.number().min(0).optional(),
});

const updateOrderItemsSchema = z.object({
  items: z.array(itemUpdateSchema).optional(),
  removeItemIds: z.array(z.number().int().positive()).optional(),
  newItems: z.array(newItemSchema).optional(),
});

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user || !ORDER_ACTION_ROLES.includes(user.role as never)) return unauthorizedResponse();
  const { id } = await params;
  const orderId = parseInt(id);
  if (isNaN(orderId)) return errorResponse("معرّف الطلب غير صالح");

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) return notFoundResponse("الطلب غير موجود");

  try {
    const body = await request.json();
    const parsed = updateOrderItemsSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const { items, removeItemIds, newItems } = parsed.data;

    if (removeItemIds?.length) {
      await prisma.orderItem.deleteMany({ where: { id: { in: removeItemIds }, orderId } });
    }

    if (items?.length) {
      for (const item of items) {
        const data: Record<string, unknown> = {};
        if (item.quantity !== undefined) data.quantity = item.quantity;
        if (item.price !== undefined) data.price = item.price;
        if (item.quantity !== undefined || item.price !== undefined) {
          const current = order.items.find((i) => i.id === item.id);
          if (current) {
            data.total = (item.quantity ?? current.quantity) * (item.price ?? current.price);
            await prisma.orderItem.update({ where: { id: item.id }, data });
          }
        }
      }
    }

    if (newItems?.length) {
      for (const ni of newItems) {
        const product = await prisma.product.findUnique({ where: { id: ni.productId } });
        if (!product) continue;
        const price = ni.price ?? product.price;
        const total = price * ni.quantity;
        await prisma.orderItem.create({
          data: { orderId, productId: ni.productId, quantity: ni.quantity, price, total },
        });
      }
    }

    const updatedItems = await prisma.orderItem.findMany({ where: { orderId }, include: { product: { include: { images: true } } } });
    const subtotal = updatedItems.reduce((sum, i) => sum + i.total, 0);
    const totalAmount = subtotal - order.discountAmount + order.deliveryFee;

    await prisma.order.update({ where: { id: orderId }, data: { subtotal, totalAmount } });

    await createAuditLog("ORDER_ITEMS_UPDATED", "Order", String(orderId), user.id, null, { itemCount: updatedItems.length });

    return successResponse({ items: updatedItems, subtotal, totalAmount }, "تم تحديث عناصر الطلب");
  } catch (error) {
    console.error("Order items update error:", error);
    return errorResponse("فشل تحديث العناصر");
  }
}
