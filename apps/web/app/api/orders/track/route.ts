import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const orderNumber = searchParams.get("orderNumber");
  const phone = searchParams.get("phone");

  if (!orderNumber || !phone) {
    return errorResponse("Order number and phone are required", "VALIDATION_ERROR");
  }

  try {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        user: { select: { phone: true, name: true } },
        items: { include: { product: { select: { name: true } } } },
        statusHistory: { orderBy: { createdAt: "desc" }, take: 5 },
        branch: { select: { name: true } },
      },
    });

    if (!order || order.user?.phone !== phone) {
      return errorResponse("Order not found", "NOT_FOUND", 404);
    }

    return successResponse({
      order: {
        orderNumber: order.orderNumber,
        status: order.status,
        totalAmount: order.totalAmount,
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        discountAmount: order.discountAmount,
        paymentMethod: order.paymentMethod,
        paymentStatus: order.paymentStatus,
        customerName: order.user?.name,
        createdAt: order.createdAt,
        items: order.items.map((i) => ({
          name: i.product?.name || "Product",
          quantity: i.quantity,
          price: i.price,
          total: i.total,
        })),
        statusHistory: order.statusHistory.map((h) => ({
          status: h.status,
          note: h.note,
          date: h.createdAt,
        })),
        branch: order.branch?.name || null,
        addressToShip: order.addressToShip,
      },
    });
  } catch (error) {
    console.error("Track order error:", error);
    return errorResponse("Failed to track order");
  }
}
