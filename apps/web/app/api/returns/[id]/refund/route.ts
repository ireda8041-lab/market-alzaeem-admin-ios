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

  const body = await request.json().catch(() => ({}));
  const adminId = parseInt(request.headers.get("x-user-id") || "0");

  const existing = await prisma.returnRequest.findUnique({
    where: { id: returnId },
    include: { user: { select: { id: true }, include: { wallet: true } } },
  });
  if (!existing) {
    return NextResponse.json({ success: false, message: "Return request not found" }, { status: 404 });
  }
  if (existing.status !== "APPROVED") {
    return NextResponse.json({ success: false, message: "Return must be approved before refund" }, { status: 400 });
  }

  const refundAmount = body.refundAmount || existing.refundAmount;
  const refundMethod = body.refundMethod || "WALLET";

  const updated = await prisma.$transaction(async (tx) => {
    if (refundMethod === "WALLET") {
      const wallet = await tx.wallet.findUnique({ where: { userId: existing.userId } });
      if (wallet) {
        const updatedWallet = await tx.wallet.update({
          where: { userId: existing.userId },
          data: { balance: { increment: refundAmount } },
        });
        await tx.walletTransaction.create({
          data: {
            type: "REFUND",
            amount: refundAmount,
            balanceAfter: updatedWallet.balance,
            pointsAfter: updatedWallet.points,
            description: `استرداد مطلب الإرجاع ${existing.returnNumber}`,
            walletId: wallet.id,
          },
        });
      }
    }

    return tx.returnRequest.update({
      where: { id: returnId },
      data: {
        status: "REFUNDED",
        refundAmount,
        refundMethod: refundMethod as never,
        refundedAt: new Date(),
        adminNote: body.adminNote || undefined,
        reviewedById: adminId,
      },
    });
  });

  const ev = {
    event: REALTIME_EVENTS.ORDER_STATUS_CHANGED,
    data: { returnId, returnNumber: existing.returnNumber, status: "REFUNDED", refundAmount },
    userId: existing.userId,
  };
  eventBus.emit(ev);
  emitToWSServer(ev);

  return NextResponse.json({ success: true, data: updated });
}
