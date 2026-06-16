import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { eventBus } from "@/lib/realtime/event-bus";
import { emitToWSServer } from "@/lib/realtime/emit-remote";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const purchaseOrderId = parseInt(id);
  if (isNaN(purchaseOrderId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  const existing = await prisma.purchaseOrder.findUnique({ where: { id: purchaseOrderId } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Purchase order not found" }, { status: 404 });
  }
  if (existing.status !== "APPROVED") {
    return NextResponse.json({ success: false, message: "Purchase order must be APPROVED before sending" }, { status: 400 });
  }

  const updated = await prisma.purchaseOrder.update({
    where: { id: purchaseOrderId },
    data: { status: "SENT" },
    include: {
      vendor: { select: { id: true, companyName: true, phone: true } },
      items: { include: { product: { select: { id: true, name: true, sku: true } } } },
    },
  });

  const ev = {
    event: "purchase_order.sent",
    data: { id: updated.id, orderNumber: updated.orderNumber, status: "SENT", vendorId: updated.vendorId },
  };
  eventBus.emit(ev);
  emitToWSServer(ev);

  return NextResponse.json({ success: true, data: updated });
}
