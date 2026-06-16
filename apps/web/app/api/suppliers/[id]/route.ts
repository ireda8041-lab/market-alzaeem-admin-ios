import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vendorId = parseInt(id);
  if (isNaN(vendorId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  const vendor = await prisma.vendor.findUnique({
    where: { id: vendorId },
    include: {
      branch: { select: { id: true, name: true } },
      _count: { select: { products: true, purchaseOrders: true } },
    },
  });

  if (!vendor) {
    return NextResponse.json({ success: false, message: "Supplier not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true, data: vendor });
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const vendorId = parseInt(id);
  if (isNaN(vendorId)) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { companyName, contactName, phone, email, address, taxId, paymentTerms, notes, commissionPct, branchId, isActive } = body;

    const existing = await prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!existing) {
      return NextResponse.json({ success: false, message: "Supplier not found" }, { status: 404 });
    }

    if (phone && phone !== existing.phone) {
      const phoneExists = await prisma.vendor.findUnique({ where: { phone } });
      if (phoneExists) {
        return NextResponse.json({ success: false, message: "A vendor with this phone already exists" }, { status: 409 });
      }
    }

    const updateData: Record<string, unknown> = {};
    if (companyName !== undefined) updateData.companyName = companyName;
    if (contactName !== undefined) updateData.contactName = contactName;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (address !== undefined) updateData.address = address;
    if (taxId !== undefined) updateData.taxId = taxId;
    if (paymentTerms !== undefined) updateData.paymentTerms = paymentTerms;
    if (notes !== undefined) updateData.notes = notes;
    if (commissionPct !== undefined) updateData.commissionPct = commissionPct;
    if (branchId !== undefined) updateData.branchId = branchId;
    if (isActive !== undefined) updateData.isActive = isActive;

    const updated = await prisma.vendor.update({
      where: { id: vendorId },
      data: updateData,
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error) {
    console.error("[SUPPLIERS_PATCH]", error);
    return NextResponse.json({ success: false, message: "Internal server error" }, { status: 500 });
  }
}
