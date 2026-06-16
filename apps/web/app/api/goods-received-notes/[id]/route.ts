import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const grnId = parseInt(id);
  if (isNaN(grnId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  const grn = await prisma.goodsReceivedNote.findUnique({
    where: { id: grnId },
    include: {
      purchaseOrder: {
        include: {
          items: {
            include: {
              product: { select: { id: true, name: true, sku: true, imageUrl: true } },
            },
          },
          vendor: { select: { id: true, companyName: true } },
        },
      },
      items: {
        include: {
          product: { select: { id: true, name: true, sku: true, imageUrl: true } },
          purchaseOrderItem: true,
        },
      },
      receivedBy: { select: { id: true, name: true } },
      branch: { select: { id: true, name: true } },
    },
  });

  if (!grn) {
    return NextResponse.json({ success: false, message: "Goods received note not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: grn });
}
