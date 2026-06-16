import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { eventBus, REALTIME_EVENTS } from "@/lib/realtime/event-bus";
import { emitToWSServer } from "@/lib/realtime/emit-remote";

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const returnId = parseInt(id);
  if (isNaN(returnId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  const adminId = parseInt(request.headers.get("x-user-id") || "0");
  const body = await request.json().catch(() => ({}));

  const existing = await prisma.returnRequest.findUnique({ where: { id: returnId } });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Return request not found" }, { status: 404 });
  }
  if (existing.status !== "PENDING") {
    return NextResponse.json({ success: false, message: "Return request is not pending" }, { status: 400 });
  }

  const updated = await prisma.returnRequest.update({
    where: { id: returnId },
    data: {
      status: "APPROVED",
      reviewedById: adminId,
      reviewedAt: new Date(),
      adminNote: body.adminNote || undefined,
      refundAmount: body.refundAmount || existing.refundAmount,
      refundMethod: body.refundMethod || existing.refundMethod,
    },
    include: {
      user: { select: { id: true, name: true } },
      order: { select: { id: true, orderNumber: true } },
    },
  });

  const ev = {
    event: REALTIME_EVENTS.ORDER_STATUS_CHANGED,
    data: { returnId, returnNumber: existing.returnNumber, status: "APPROVED" },
    userId: existing.userId,
  };
  eventBus.emit(ev);
  emitToWSServer(ev);

  return NextResponse.json({ success: true, data: updated });
}
