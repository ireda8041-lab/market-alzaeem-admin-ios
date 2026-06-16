import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { z } from "zod";
import { createAuditLog } from "@/lib/audit";

const quotationSchema = z.object({
  items: z.array(z.object({
    productId: z.number().int().min(1),
    quantity: z.number().int().min(1),
  })).min(1),
  notes: z.string().max(1000).optional().nullable(),
});

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  if (user.customerType !== "B2B") {
    return errorResponse("Only B2B customers can request quotations", "B2B_ONLY");
  }

  try {
    const body = await request.json();
    const validation = quotationSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { items, notes } = validation.data;

    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
      select: { id: true, name: true, price: true, wholesalePrice: true },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));
    const quotationItems = items.map((item) => {
      const product = productMap.get(item.productId);
      return {
        productId: item.productId,
        productName: product?.name || "Unknown",
        quantity: item.quantity,
        unitPrice: product?.wholesalePrice || product?.price || 0,
        total: (product?.wholesalePrice || product?.price || 0) * item.quantity,
      };
    });

    const total = quotationItems.reduce((sum, item) => sum + item.total, 0);
    const discount = user.isApprovedB2B
      ? await prisma.b2BProfile.findUnique({ where: { userId: user.id }, select: { customDiscount: true } })
      : null;

    const customDiscount = discount?.customDiscount || 0;
    const discountedTotal = total * (1 - customDiscount / 100);

    const quotation = {
      quotationNumber: `QTN-${Date.now().toString(36).toUpperCase()}`,
      items: quotationItems,
      subtotal: total,
      discount: customDiscount,
      totalAfterDiscount: discountedTotal,
      notes: notes || "",
      customerName: user.name,
      customerPhone: user.phone,
      createdAt: new Date().toISOString(),
    };

    await createAuditLog("QUOTATION_REQUESTED", "Quotation", quotation.quotationNumber, user.id, null, { total, items: items.length });

    return successResponse({ quotation }, "Quotation generated", 201);
  } catch (error) {
    console.error("Quotation error:", error);
    return errorResponse("Failed to generate quotation");
  }
}
