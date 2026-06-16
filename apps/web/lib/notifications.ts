import { prisma } from "./prisma";
import { NotificationType, Role } from "@prisma/client";
import { sendPushNotification } from "./firebase";
import { ADMIN_ROLES } from "./rbac";
import { eventBus, REALTIME_EVENTS } from "@/lib/realtime/event-bus";
import { emitToWSServer } from "@/lib/realtime/emit-remote";
import { sendOrderStatusEmail } from "./email";

export async function createNotification(
  title: string,
  body: string,
  type: NotificationType,
  userId?: number | null,
  data?: Record<string, unknown>
) {
  return prisma.notification.create({
    data: {
      title,
      body,
      type,
      userId,
      data: data as object,
    },
  });
}

export async function sendNewOrderNotification(orderId: number) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { branch: true },
  });

  if (!order) return;

  const adminRoleFilter = ADMIN_ROLES.filter(
    (r) => r !== "CUSTOMER" && r !== "B2B_CUSTOMER"
  );

  const whereClause: Record<string, unknown> = {
    role: { in: adminRoleFilter },
    isActive: true,
  };

  if (order.branchId) {
    whereClause.OR = [
      { branchId: order.branchId },
      { role: { in: ["SUPER_ADMIN", "ADMIN", "MANAGER"] } },
    ];
  }

  const admins = await prisma.user.findMany({
    where: whereClause as never,
    include: { fcmTokens: true },
  });

  const allTokens: string[] = [];
  for (const admin of admins) {
    for (const fcm of admin.fcmTokens) {
      allTokens.push(fcm.token);
    }
  }

  const notificationTitle = "طلب جديد";
  const notificationBody = `طلب #${order.orderNumber} تم استلامه`;

  await sendPushNotification(allTokens, notificationTitle, notificationBody, {
    type: "ORDER_CREATED",
    orderId: String(order.id),
    orderNumber: order.orderNumber,
  });

  if (admins.length > 0) {
    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        title: notificationTitle,
        body: notificationBody,
        type: "ORDER_CREATED",
        userId: admin.id,
        data: { orderId: order.id, orderNumber: order.orderNumber },
      })),
    });
  }

  const orderEvent = {
    event: REALTIME_EVENTS.ORDER_NEW,
    data: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      totalAmount: order.totalAmount,
      branchId: order.branchId,
    },
    channel: order.branchId ? "branch" : "admin",
  } as const;
  eventBus.emit(orderEvent);
  emitToWSServer(orderEvent);
}

export async function sendOrderStatusNotification(orderId: number, newStatus: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      user: { include: { fcmTokens: true } },
    },
  });

  if (!order) return;

  const customerTokens = order.user.fcmTokens.map((t) => t.token);

  const statusLabels: Record<string, string> = {
    PENDING: "قيد الانتظار",
    ACCEPTED: "تم القبول",
    PREPARING: "قيد التحضير",
    READY: "جاهز",
    OUT_FOR_DELIVERY: "قيد التوصيل",
    DELIVERED: "تم التوصيل",
    CANCELLED: "ملغي",
    REJECTED: "مرفوض",
    RETURNED: "مرتجع",
  };

  const statusLabel = statusLabels[newStatus] || newStatus;
  const title = "تحديث الطلب";
  const body = `طلبك #${order.orderNumber} أصبح ${statusLabel}`;

  await sendPushNotification(customerTokens, title, body, {
    type: "ORDER_STATUS_CHANGED",
    orderId: String(order.id),
    orderNumber: order.orderNumber,
    status: newStatus,
  });

  if (order.user.email) {
    sendOrderStatusEmail(order.user.email, order.orderNumber, newStatus, statusLabel);
  }

  await createNotification(title, body, "ORDER_STATUS_CHANGED", order.userId, {
    orderId: order.id,
    orderNumber: order.orderNumber,
    status: newStatus,
  });

  const statusEvent = {
    event: REALTIME_EVENTS.ORDER_STATUS_CHANGED,
    data: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: newStatus,
    },
  };

  eventBus.emit({ ...statusEvent, userId: order.userId });
  emitToWSServer({ ...statusEvent, userId: order.userId });

  eventBus.emit({ ...statusEvent, channel: "admin" });
  emitToWSServer({ ...statusEvent, channel: "admin" });
}

export async function sendLowStockNotification(productId: number) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return;

  const adminRoles: Role[] = ["SUPER_ADMIN", "ADMIN", "INVENTORY_MANAGER"];
  const admins = await prisma.user.findMany({
    where: {
      role: { in: adminRoles },
      isActive: true,
    },
    include: { fcmTokens: true },
  });

  const title = "تنبيه مخزون منخفض";
  const body = `${product.name} متبقي منه ${product.stock} وحدة فقط`;

  const allTokens = admins.flatMap((admin) => admin.fcmTokens.map((t) => t.token));
  if (allTokens.length > 0) {
    await sendPushNotification(allTokens, title, body, {
      type: "LOW_STOCK",
      productId: String(product.id),
    });
  }

  if (admins.length > 0) {
    await prisma.notification.createMany({
      data: admins.map((admin) => ({
        title,
        body,
        type: "LOW_STOCK",
        userId: admin.id,
        data: { productId: product.id, stock: product.stock },
      })),
    });
  }

  const lowStockEvent = {
    event: REALTIME_EVENTS.INVENTORY_LOW,
    data: { productId: product.id, productName: product.name, stock: product.stock },
    channel: "admin" as const,
  };
  eventBus.emit(lowStockEvent);
  emitToWSServer(lowStockEvent);
}
