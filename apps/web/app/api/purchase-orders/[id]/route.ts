import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const purchaseOrderId = parseInt(id);
  if (isNaN(purchaseOrderId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  const purchaseOrder = await prisma.purchaseOrder.findUnique({
    where: { id: purchaseOrderId },
    include: {
      vendor: true,
      items: {
        include: {
          product: { select: { id: true, name: true, slug: true, sku: true, imageUrl: true, price: true } },
        },
      },
      goodsReceivedNotes: {
        include: {
          items: {
            include: {
              product: { select: { id: true, name: true, sku: true } },
            },
          },
          receivedBy: { select: { id: true, name: true } },
        },
      },
      orderedBy: { select: { id: true, name: true } },
      approvedBy: { select: { id: true, name: true } },
      branch: { select: { id: true, name: true } },
    },
  });

  if (!purchaseOrder) {
    return NextResponse.json({ success: false, message: "Purchase order not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: purchaseOrder });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const purchaseOrderId = parseInt(id);
  if (isNaN(purchaseOrderId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { notes, expectedDate, items } = body;

    const existing = await prisma.purchaseOrder.findUnique({
      where: { id: purchaseOrderId },
      include: { items: true },
    });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Purchase order not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (notes !== undefined) updateData.notes = notes;
    if (expectedDate !== undefined) updateData.expectedDate = new Date(expectedDate);

    if (items?.length) {
      const totalAmount = items.reduce((sum: number, item: { quantity: number; unitPrice: number }) => {
        return sum + item.quantity * item.unitPrice;
      }, 0);
      updateData.totalAmount = totalAmount;

      await prisma.purchaseOrderItem.deleteMany({ where: { purchaseOrderId } });

      const updated = await prisma.purchaseOrder.update({
        where: { id: purchaseOrderId },
        data: {
          ...updateData,
          items: {
            create: items.map((item: { productId: number; quantity: number; unitPrice: number }) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.quantity * item.unitPrice,
            })),
          },
        },
        include: {
          vendor: { select: { id: true, companyName: true } },
          items: { include: { product: { select: { id: true, name: true, sku: true } } } },
        },
      });

      return NextResponse.json({ success: true, data: updated });
    }

    const updated = await prisma.purchaseOrder.update({
      where: { id: purchaseOrderId },
      data: updateData,
      include: {
        vendor: { select: { id: true, companyName: true } },
        items: { include: { product: { select: { id: true, name: true, sku: true } } } },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("[PURCHASE_ORDERS_PATCH]", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
