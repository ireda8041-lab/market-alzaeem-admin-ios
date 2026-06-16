import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { notificationSchema } from "@/lib/validations";
import { createNotification } from "@/lib/notifications";
import { sendPushNotification } from "@/lib/firebase";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "notifications.send")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "30");
    const type = searchParams.get("type") || undefined;

    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (type) where.type = type;

    const [notifications, total] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.notification.count({ where }),
    ]);

    return successResponse({
      notifications,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Notifications fetch error:", error);
    return errorResponse("Failed to fetch notifications");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "notifications.send")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = notificationSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { title, body: notifBody, type, userId, role, data } = validation.data;

    let sentTo = 0;
    let pushAttempted = 0;

    if (userId) {
      const targetUser = await prisma.user.findUnique({
        where: { id: userId },
        include: { fcmTokens: true },
      });

      if (targetUser) {
        const tokens = targetUser.fcmTokens.map((t) => t.token);
        if (tokens.length > 0) {
          await sendPushNotification(tokens, title, notifBody, data as Record<string, string>);
          pushAttempted = tokens.length;
        }
        await createNotification(title, notifBody, type, userId, data as Record<string, unknown>);
        sentTo = 1;
      }
    } else if (role) {
      const users = await prisma.user.findMany({
        where: { role: role as never, isActive: true },
        include: { fcmTokens: true },
      });

      const allTokens = users.flatMap((u) => u.fcmTokens.map((t) => t.token));
      if (allTokens.length > 0) {
        await sendPushNotification(allTokens, title, notifBody, data as Record<string, string>);
        pushAttempted = allTokens.length;
      }

      await prisma.notification.createMany({
        data: users.map((u) => ({
          title, body: notifBody, type, userId: u.id, data: data as object,
        })),
      });
      sentTo = users.length;
    } else {
      const allUsers = await prisma.user.findMany({
        where: { isActive: true },
      });

      const usersWithTokens = await prisma.user.findMany({
        where: { isActive: true, fcmTokens: { some: {} } },
        include: { fcmTokens: true },
      });

      const allTokens = usersWithTokens.flatMap((u) => u.fcmTokens.map((t) => t.token));
      if (allTokens.length > 0) {
        await sendPushNotification(allTokens, title, notifBody, data as Record<string, string>);
        pushAttempted = allTokens.length;
      }

      await prisma.notification.createMany({
        data: allUsers.map((u) => ({
          title, body: notifBody, type, userId: u.id, data: data as object,
        })),
      });
      sentTo = allUsers.length;
    }

    return successResponse({ sentTo, pushAttempted }, "Notification sent");
  } catch (error) {
    console.error("Notification send error:", error);
    return errorResponse("Failed to send notification");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "notifications.send")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const scope = searchParams.get("scope") || "all";
    const beforeDate = searchParams.get("beforeDate");

    const where: Record<string, unknown> = {};
    if (scope === "admin_only") {
      const adminRoles = ["SUPER_ADMIN", "ADMIN", "MANAGER", "BRANCH_MANAGER", "DELIVERY_MANAGER", "INVENTORY_MANAGER", "ACCOUNTANT", "DELIVERY_AGENT", "SALES_REP"];
      const adminUsers = await prisma.user.findMany({ where: { role: { in: adminRoles as never[] } }, select: { id: true } });
      where.userId = { in: adminUsers.map(u => u.id) };
    }
    if (beforeDate) where.createdAt = { lt: new Date(beforeDate) };

    const result = await prisma.notification.deleteMany({ where });
    return successResponse({ deleted: result.count }, "Notifications cleared");
  } catch (error) {
    console.error("Notification clear error:", error);
    return errorResponse("Failed to clear notifications");
  }
}