import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "inventory.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const branchId = searchParams.get("branchId");
    const lowStock = searchParams.get("lowStock");
    const search = searchParams.get("search");
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");

    const skip = (page - 1) * limit;

    if (branchId) {
      const where: Record<string, unknown> = { branchId: parseInt(branchId) };
      if (search) {
        where.product = { name: { contains: search, mode: "insensitive" } };
      }
      if (lowStock === "true") {
        where.quantity = { lte: 5 };
      }

      const [items, total] = await Promise.all([
        prisma.inventoryItem.findMany({
          where: where as never,
          include: {
            product: {
              select: {
                id: true, name: true, slug: true, sku: true,
                price: true, imageUrl: true, minStockAlert: true, isActive: true,
              },
            },
            branch: { select: { id: true, name: true } },
          },
          skip,
          take: limit,
          orderBy: [{ quantity: "asc" }, { product: { name: "asc" } }],
        }),
        prisma.inventoryItem.count({ where: where as never }),
      ]);

      return successResponse({
        inventory: items,
        pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
      });
    }

    const branches = await prisma.branch.findMany({
      include: {
        inventory: {
          include: {
            product: {
              select: { id: true, name: true, slug: true, sku: true, price: true, imageUrl: true },
            },
          },
        },
      },
    });

    return successResponse({ branches });
  } catch (error) {
    console.error("Inventory fetch error:", error);
    return errorResponse("Failed to fetch inventory");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "inventory.adjust")) return unauthorizedResponse();

  try {
    const { branchId, productId, quantity, reservedQty } = await request.json();

    if (!branchId || !productId) {
      return errorResponse("Branch ID and Product ID are required");
    }

    const inventory = await prisma.inventoryItem.upsert({
      where: { productId_branchId: { productId, branchId } },
      update: {
        quantity: quantity !== undefined ? quantity : undefined,
        reservedQty: reservedQty !== undefined ? reservedQty : undefined,
      },
      create: {
        productId,
        branchId,
        quantity: quantity || 0,
        reservedQty: reservedQty || 0,
      },
    });

    await createAuditLog("INVENTORY_ADJUSTED", "InventoryItem", String(inventory.id), user.id, null, { quantity, reservedQty });

    return successResponse({ inventory }, "Inventory updated");
  } catch (error) {
    console.error("Inventory adjust error:", error);
    return errorResponse("Failed to adjust inventory");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "inventory.transfer")) return unauthorizedResponse();

  try {
    const { productId, fromBranchId, toBranchId, quantity } = await request.json();

    if (!productId || !fromBranchId || !toBranchId || !quantity) {
      return errorResponse("Missing required fields");
    }

    await prisma.$transaction(async (tx) => {
      const fromInv = await tx.inventoryItem.findUnique({
        where: { productId_branchId: { productId, branchId: fromBranchId } },
      });
      if (!fromInv || fromInv.quantity < quantity) {
        throw new Error("Insufficient stock in source branch");
      }

      await tx.inventoryItem.update({
        where: { id: fromInv.id },
        data: { quantity: { decrement: quantity } },
      });

      await tx.inventoryItem.upsert({
        where: { productId_branchId: { productId, branchId: toBranchId } },
        update: { quantity: { increment: quantity } },
        create: { productId, branchId: toBranchId, quantity },
      });
    });

    await createAuditLog("INVENTORY_TRANSFERRED", "InventoryItem", String(productId), user.id, null, {
      fromBranchId,
      toBranchId,
      quantity,
    });

    return successResponse(null, "Stock transferred successfully");
  } catch (error) {
    console.error("Inventory transfer error:", error);
    return errorResponse("Failed to transfer stock");
  }
}
