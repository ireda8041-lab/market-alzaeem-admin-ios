import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search");
  const branchId = searchParams.get("branchId");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  const where: Record<string, unknown> = {};
  if (branchId) where.branchId = parseInt(branchId);
  if (search) {
    where.OR = [
      { companyName: { contains: search, mode: "insensitive" } },
      { phone: { contains: search } },
      { contactName: { contains: search, mode: "insensitive" } },
    ];
  }

  const [suppliers, total] = await Promise.all([
    prisma.vendor.findMany({
      where: where as never,
      include: {
        _count: { select: { products: true, purchaseOrders: true } },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.vendor.count({ where: where as never }),
  ]);

  return NextResponse.json({
    success: true,
    data: { suppliers, total, page, limit, totalPages: Math.ceil(total / limit) },
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { companyName, contactName, phone, email, address, taxId, paymentTerms, notes, commissionPct, branchId } = body;

    if (!companyName || !contactName || !phone) {
      return NextResponse.json({ success: false, message: "Missing required fields: companyName, contactName, phone" }, { status: 400 });
    }

    const existing = await prisma.vendor.findUnique({ where: { phone } });
    if (existing) {
      return NextResponse.json({ success: false, message: "A vendor with this phone already exists" }, { status: 409 });
    }

    const vendor = await prisma.vendor.create({
      data: {
        companyName,
        contactName,
        phone,
        email: email || null,
        address: address || null,
        taxId: taxId || null,
        paymentTerms: paymentTerms || null,
        notes: notes || null,
        commissionPct: commissionPct ?? 0,
        branchId: branchId || null,
      },
    });

    return NextResponse.json({ success: true, data: vendor }, { status: 201 });
  } catch (error) {
    console.error("[SUPPLIERS_POST]", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
