import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { eventBus } from "@/lib/realtime/event-bus";
import { emitToWSServer } from "@/lib/realtime/emit-remote";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const vendorId = searchParams.get("vendorId");
  const branchId = searchParams.get("branchId");
  const search = searchParams.get("search");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (vendorId) where.vendorId = parseInt(vendorId);
  if (branchId) where.branchId = parseInt(branchId);
  if (search) where.orderNumber = { contains: search };

  const [purchaseOrders, total] = await Promise.all([
    prisma.purchaseOrder.findMany({
      where: where as never,
      include: {
        vendor: { select: { id: true, companyName: true, phone: true } },
        items: { select: { id: true, quantity: true, unitPrice: true, total: true, receivedQuantity: true, product: { select: { id: true, name: true, sku: true } } } },
        orderedBy: { select: { id: true, name: true } },
        _count: { select: { goodsReceivedNotes: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.purchaseOrder.count({ where: where as never }),
  ]);

  return NextResponse.json({
    success: true,
    data: { purchaseOrders, total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { vendorId, branchId, expectedDate, notes, items } = body;
    const orderedById = parseInt(request.headers.get("x-user-id") || "0");

    if (!vendorId || !items?.length) {
      return NextResponse.json({ success: false, message: "Missing required fields: vendorId, items" }, { status: 400 });
    }

    const vendor = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) {
      return NextResponse.json({ success: false, message: "Vendor not found" }, { status: 404 });
    }

    for (const item of items) {
      const product = await prisma.product.findUnique({ where: { id: item.productId } });
      if (!product) {
        return NextResponse.json({ success: false, message: `Product not found: ${item.productId}` }, { status: 404 });
      }
    }

    const count = await prisma.purchaseOrder.count();
    const orderNumber = `PO-${String(count + 1).padStart(5, "0")}`;

    const totalAmount = items.reduce((sum: number, item: { quantity: number; unitPrice: number }) => {
      return sum + item.quantity * item.unitPrice;
    }, 0);

    const purchaseOrder = await prisma.purchaseOrder.create({
      data: {
        orderNumber,
        status: "DRAFT",
        totalAmount,
        expectedDate: expectedDate ? new Date(expectedDate) : null,
        notes,
        vendorId,
        branchId: branchId || null,
        orderedById: orderedById || null,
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
        orderedBy: { select: { id: true, name: true } },
      },
    });

    const ev = {
      event: "purchase_order.created",
      data: { id: purchaseOrder.id, orderNumber, vendorId, totalAmount, status: "DRAFT" },
    };
    eventBus.emit(ev);
    emitToWSServer(ev);

    return NextResponse.json({ success: true, data: purchaseOrder }, { status: 201 });
  } catch (error) {
    console.error("[PURCHASE_ORDERS_POST]", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
