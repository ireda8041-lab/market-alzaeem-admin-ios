import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const returnId = parseInt(id);
  if (isNaN(returnId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  const returnRequest = await prisma.returnRequest.findUnique({
    where: { id: returnId },
    include: {
      user: { select: { id: true, name: true, phone: true, email: true } },
      order: {
        select: {
          id: true, orderNumber: true, totalAmount: true, subtotal: true,
          discountAmount: true, deliveryFee: true, status: true, paymentStatus: true,
          paymentMethod: true, createdAt: true,
        },
      },
      items: {
        include: {
          product: { select: { id: true, name: true, slug: true, imageUrl: true, sku: true, price: true } },
        },
      },
      images: true,
      reviewedBy: { select: { id: true, name: true } },
    },
  });

  if (!returnRequest) {
    return NextResponse.json({ success: false, message: "Return request not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: returnRequest });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const returnId = parseInt(id);
  if (isNaN(returnId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { adminNote, refundAmount, refundMethod } = body;

    const updateData: Record<string, unknown> = {};
    if (adminNote !== undefined) updateData.adminNote = adminNote;
    if (refundAmount !== undefined) updateData.refundAmount = refundAmount;
    if (refundMethod !== undefined) updateData.refundMethod = refundMethod;

    const updated = await prisma.returnRequest.update({
      where: { id: returnId },
      data: updateData,
      include: {
        items: { include: { product: { select: { id: true, name: true } } } },
        order: { select: { id: true, orderNumber: true } },
      },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("[RETURNS_PATCH]", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
