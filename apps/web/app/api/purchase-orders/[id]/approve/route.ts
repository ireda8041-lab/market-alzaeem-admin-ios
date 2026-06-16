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

  const approvedById = parseInt(request.headers.get("x-user-id") || "0");
  const body = await request.json().catch(() => ({}));

  const existing = await prisma.purchaseOrder.findUnique({ where: { id: purchaseOrderId } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Purchase order not found" }, { status: 404 });
  }
  if (existing.status !== "PENDING_APPROVAL") {
    return NextResponse.json({ success: false, message: "Purchase order must be in PENDING_APPROVAL status" }, { status: 400 });
  }

  const updated = await prisma.purchaseOrder.update({
    where: { id: purchaseOrderId },
    data: {
      status: "APPROVED",
      approvedById: approvedById || null,
      notes: body.notes !== undefined ? body.notes : existing.notes,
    },
    include: {
      vendor: { select: { id: true, companyName: true } },
      items: { include: { product: { select: { id: true, name: true } } } },
      approvedBy: { select: { id: true, name: true } },
    },
  });

  const ev = {
    event: "purchase_order.approved",
    data: { id: updated.id, orderNumber: updated.orderNumber, status: "APPROVED", approvedById },
  };
  eventBus.emit(ev);
  emitToWSServer(ev);

  return NextResponse.json({ success: true, data: updated });
}
