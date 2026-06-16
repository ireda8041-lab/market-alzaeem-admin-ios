import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { eventBus } from "@/lib/realtime/event-bus";
import { emitToWSServer } from "@/lib/realtime/emit-remote";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const purchaseOrderId = searchParams.get("purchaseOrderId");
  const branchId = searchParams.get("branchId");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (purchaseOrderId) where.purchaseOrderId = parseInt(purchaseOrderId);
  if (branchId) where.branchId = parseInt(branchId);

  const [grns, total] = await Promise.all([
    prisma.goodsReceivedNote.findMany({
      where: where as never,
      include: {
        purchaseOrder: { select: { id: true, orderNumber: true, status: true, vendor: { select: { id: true, companyName: true } } } },
        receivedBy: { select: { id: true, name: true } },
        _count: { select: { items: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.goodsReceivedNote.count({ where: where as never }),
  ]);

  return NextResponse.json({
    success: true,
    data: { grns, total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { purchaseOrderId, branchId, notes, items } = body;
    const receivedById = parseInt(request.headers.get("x-user-id") || "0");

    if (!purchaseOrderId || !items?.length) {
      return NextResponse.json({ success: false, message: "Missing required fields: purchaseOrderId, items" }, { status: 400 });
    }

    const purchaseOrder = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: { items: true },
    });
    if (!purchaseOrder) {
      return NextResponse.json({ success: false, message: "Purchase order not found" }, { status: 404 });
    }
    if (purchaseOrder.status === "CANCELLED") {
      return NextResponse.json({ success: false, message: "Cannot receive goods for a cancelled purchase order" }, { status: 400 });
    }

    for (const item of items) {
      const poItem = purchaseOrder.items.find((i) => i.id === item.purchaseOrderItemId);
      if (!poItem) {
        return NextResponse.json({ success: false, message: `Purchase order item not found: ${item.purchaseOrderItemId}` }, { status: 404 });
      }
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product) {
        return NextResponse.json({ success: false, message: `Product not found: ${item.productId}` }, { status: 404 });
      }
    }

    const count = await prisma.goodsReceivedNote.count();
    const grnNumber = `GRN-${String(count + 1).padStart(5, "0")}`;

    const grn = await prisma.goodsReceivedNote.create({
      data: {
        grnNumber,
        notes,
        purchaseOrderId,
        branchId: branchId || null,
        receivedById: receivedById || null,
        items: {
          create: items.map((item: { purchaseOrderItemId: number; productId: number; quantityReceived: number; condition?: string }) => ({
            purchaseOrderItemId: item.purchaseOrderItemId,
            productId: item.productId,
            quantityReceived: item.quantityReceived,
            condition: item.condition || null,
          })),
        },
      },
      include: {
        purchaseOrder: { select: { id: true, orderNumber: true } },
        items: {
          include: {
            product: { select: { id: true, name: true, sku: true } },
            purchaseOrderItem: true,
          },
        },
        receivedBy: { select: { id: true, name: true } },
      },
    });

    for (const item of items) {
      const poItem = purchaseOrder.items.find((i) => i.id === item.purchaseOrderItemId)!;
      const newReceivedQty = poItem.receivedQuantity + item.quantityReceived;
      await prisma.purchaseOrderItem.update({
        where: { id: item.purchaseOrderItemId },
        data: { receivedQuantity: newReceivedQty },
      });
    }

    const updatedPO = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: { items: true },
    });

    const allFullyReceived = updatedPO!.items.every((i) => i.receivedQuantity >= i.quantity);
    let newStatus: string;
    if (allFullyReceived) {
      newStatus = "RECEIVED";
    } else {
      newStatus = "PARTIALLY_RECEIVED";
    }

    await prisma.purchaseOrder.update({
      where: { id: purchaseOrderId },
      data: { status: newStatus as never },
    });

    const ev = {
      event: "goods_received.created",
      data: {
        id: grn.id,
        grnNumber,
        purchaseOrderId,
        status: newStatus,
        itemCount: items.length,
      },
    };
    eventBus.emit(ev);
    emitToWSServer(ev);

    return NextResponse.json({ success: true, data: { ...grn, purchaseOrderStatus: newStatus } }, { status: 201 });
  } catch (error) {
    console.error("[GRN_POST]", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
