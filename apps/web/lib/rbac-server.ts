import { prisma } from "./prisma";
import { hasPermission } from "./rbac";

export async function checkPermission(userId: number, permission: string): Promise<boolean> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true },
  });
  if (!user) return false;
  return hasPermission(user.role, permission);
}
