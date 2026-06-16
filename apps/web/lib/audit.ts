import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

export async function createAuditLog(
  action: string,
  entity: string,
  entityId: string | null,
  userId: number | null,
  oldValue?: unknown,
  newValue?: unknown,
  ipAddress?: string
) {
  return prisma.auditLog.create({
    data: {
      action,
      entity,
      entityId,
      userId,
      oldValue: oldValue !== undefined ? (oldValue as Prisma.InputJsonValue) : undefined,
      newValue: newValue !== undefined ? (newValue as Prisma.InputJsonValue) : undefined,
      ipAddress,
    },
  });
}
