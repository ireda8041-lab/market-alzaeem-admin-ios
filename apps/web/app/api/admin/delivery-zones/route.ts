import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { z } from "zod";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

const deliveryZoneSchema = z.object({
  name: z.string().min(1).max(200),
  city: z.string().max(100).optional().nullable(),
  areas: z.array(z.string()).default([]),
  deliveryFee: z.number().min(0).default(0),
  minOrder: z.number().min(0).default(0),
  estimatedDays: z.number().int().min(0).optional().nullable(),
  isActive: z.boolean().default(true),
  branchIds: z.array(z.number().int()).optional(),
});

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "branches.view")) return unauthorizedResponse();

  try {
    const zones = await prisma.deliveryZone.findMany({
      include: { branches: { include: { branch: true } }, _count: { select: { orders: true } } },
      orderBy: { name: "asc" },
    });
    return successResponse({ zones });
  } catch (error) {
    console.error("Delivery zones fetch error:", error);
    return errorResponse("Failed to fetch delivery zones");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = deliveryZoneSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { branchIds, ...data } = validation.data;

    const zone = await prisma.deliveryZone.create({
      data: {
        name: data.name,
        city: data.city,
        areas: data.areas,
        deliveryFee: data.deliveryFee,
        minOrder: data.minOrder,
        estimatedDays: data.estimatedDays,
        isActive: data.isActive,
        branches: branchIds?.length
          ? { create: branchIds.map((branchId: number) => ({ branchId })) }
          : undefined,
      },
      include: { branches: { include: { branch: true } } },
    });

    await createAuditLog("DELIVERY_ZONE_CREATED", "DeliveryZone", String(zone.id), user.id, null, { name: zone.name });

    return successResponse({ zone }, "Delivery zone created", 201);
  } catch (error) {
    console.error("Delivery zone create error:", error);
    return errorResponse("Failed to create delivery zone");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const { id, branchIds, ...data } = await request.json();
    if (!id) return errorResponse("Zone ID is required");

    const zone = await prisma.$transaction(async (tx) => {
      await tx.branchZone.deleteMany({ where: { deliveryZoneId: id } });

      return tx.deliveryZone.update({
        where: { id },
        data: {
          ...data,
          areas: data.areas,
          branches: branchIds?.length
            ? { create: branchIds.map((branchId: number) => ({ branchId })) }
            : undefined,
        },
        include: { branches: { include: { branch: true } } },
      });
    });

    await createAuditLog("DELIVERY_ZONE_UPDATED", "DeliveryZone", String(id), user.id, null, data);

    return successResponse({ zone }, "Delivery zone updated");
  } catch (error) {
    console.error("Delivery zone update error:", error);
    return errorResponse("Failed to update delivery zone");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const id = parseInt(searchParams.get("id") || "");
    if (!id) return errorResponse("Zone ID is required");

    await prisma.deliveryZone.delete({ where: { id } });
    await createAuditLog("DELIVERY_ZONE_DELETED", "DeliveryZone", String(id), user.id);

    return successResponse(null, "Delivery zone deleted");
  } catch (error) {
    console.error("Delivery zone delete error:", error);
    return errorResponse("Failed to delete delivery zone");
  }
}
