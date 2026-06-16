import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { eventBus, REALTIME_EVENTS } from "@/lib/realtime/event-bus";
import { emitToWSServer } from "@/lib/realtime/emit-remote";

const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN", "MANAGER"];

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const userId = searchParams.get("userId");
  const orderId = searchParams.get("orderId");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (userId) where.userId = parseInt(userId);
  if (orderId) where.orderId = parseInt(orderId);

  const [returns, total] = await Promise.all([
    prisma.returnRequest.findMany({
      where: where as never,
      include: {
        user: { select: { id: true, name: true, phone: true } },
        order: { select: { id: true, orderNumber: true, totalAmount: true } },
        items: { include: { product: { select: { id: true, name: true, imageUrl: true } } } },
        reviewedBy: { select: { id: true, name: true } },
        _count: { select: { images: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.returnRequest.count({ where: where as never }),
  ]);

  return NextResponse.json({
    success: true,
    data: { returns, total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orderId, reason, customerNote, items, images } = body;
    const userId = parseInt(request.headers.get("x-user-id") || "0");

    if (!orderId || !reason || !items?.length) {
      return NextResponse.json({ success: false, message: "Missing required fields" }, { status: 400 });
    }

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) {
      return NextResponse.json({ success: false, message: "Order not found" }, { status: 404 });
    }
    if (order.userId !== userId) {
      return NextResponse.json({ success: false, message: "Unauthorized" }, { status: 403 });
    }

    const count = await prisma.returnRequest.count();
    const returnNumber = `RET-${String(count + 1).padStart(5, "0")}`;

    const returnRequest = await prisma.returnRequest.create({
      data: {
        returnNumber,
        reason,
        customerNote,
        orderId,
        userId,
        refundAmount: 0,
        items: {
          create: items.map((item: { productId: number; quantity: number; price: number; reason?: string }) => ({
            productId: item.productId,
            quantity: item.quantity,
            price: item.price,
            reason: item.reason,
          })),
        },
        images: images?.length ? {
          create: images.map((url: string) => ({ url })),
        } : undefined,
      },
      include: {
        items: { include: { product: { select: { id: true, name: true, imageUrl: true } } } },
        order: { select: { id: true, orderNumber: true } },
      },
    });

    const notificationEvent = {
      event: REALTIME_EVENTS.ORDER_STATUS_CHANGED,
      data: { returnId: returnRequest.id, returnNumber, orderId, reason, status: "PENDING" },
      channel: "admin" as const,
    };
    eventBus.emit(notificationEvent);
    emitToWSServer(notificationEvent);

    return NextResponse.json({ success: true, data: returnRequest }, { status: 201 });
  } catch (error) {
    console.error("[RETURNS_POST]", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
