import { Queue, Worker } from "bullmq";

let connection: any = undefined;

if (process.env.REDIS_URL) {
  try {
    const url = new URL(process.env.REDIS_URL);
    connection = { host: url.hostname, port: parseInt(url.port || "6379") };
    if (url.password) (connection as any).password = url.password;
  } catch {}
}

const DEFAULT_OPTS: any = { connection, removeOnComplete: { count: 100 }, removeOnFail: { count: 50 } };

let orderQueue: Queue | null = null;
let notificationQueue: Queue | null = null;

function getOrderQueue(): Queue | null {
  if (!connection) return null;
  if (!orderQueue) orderQueue = new Queue("orders", DEFAULT_OPTS);
  return orderQueue;
}

function getNotificationQueue(): Queue | null {
  if (!connection) return null;
  if (!notificationQueue) notificationQueue = new Queue("notifications", DEFAULT_OPTS);
  return notificationQueue;
}

export async function enqueueOrderCreatedJob(orderId: number) {
  const q = getOrderQueue();
  if (!q) return;
  await q.add("order-created", { orderId }, { attempts: 3, backoff: { type: "exponential", delay: 5000 } });
}

export async function enqueueStatusChangeJob(orderId: number, newStatus: string) {
  const q = getOrderQueue();
  if (!q) return;
  await q.add("order-status-changed", { orderId, newStatus }, { attempts: 3, backoff: { type: "exponential", delay: 3000 } });
}

export async function enqueueLowStockJob(productId: number) {
  const q = getNotificationQueue();
  if (!q) return;
  await q.add("low-stock-alert", { productId }, { attempts: 1 });
}

export async function enqueueBulkNotificationJob(title: string, body: string, targetRole?: string, targetUserId?: number) {
  const q = getNotificationQueue();
  if (!q) return;
  await q.add("bulk-notification", { title, body, targetRole, targetUserId }, { attempts: 2 });
}

export function initializeWorkers() {
  if (!connection) return;

  const orderWorker = new Worker("orders", async (job) => {
    const { prisma } = await import("./prisma");
    const { sendNewOrderNotification } = await import("./notifications");

    switch (job.name) {
      case "order-created": {
        const { orderId } = job.data as { orderId: number };
        await sendNewOrderNotification(orderId);
        break;
      }
      case "order-status-changed": {
        const { orderId, newStatus } = job.data as { orderId: number; newStatus: string };
        const { sendOrderStatusNotification } = await import("./notifications");
        await sendOrderStatusNotification(orderId, newStatus);
        break;
      }
    }
  }, { connection });

  const notificationWorker = new Worker("notifications", async (job) => {
    const { prisma } = await import("./prisma");
    const { sendPushNotification } = await import("./firebase");

    switch (job.name) {
      case "low-stock-alert": {
        const { productId } = job.data as { productId: number };
        const { sendLowStockNotification } = await import("./notifications");
        await sendLowStockNotification(productId);
        break;
      }
      case "bulk-notification": {
        const { title, body, targetRole, targetUserId } = job.data;
        const where: any = { isActive: true };
        if (targetUserId) where.id = targetUserId;
        else if (targetRole) {
          if (targetRole === "B2C") where.role = "CUSTOMER";
          else if (targetRole === "B2B") where.role = "B2B_CUSTOMER";
          else where.role = targetRole;
        }
        const users = await prisma.user.findMany({ where, include: { fcmTokens: { select: { token: true } } }, take: 5000 });
        const tokens: string[] = [];
        for (const u of users) {
          for (const t of u.fcmTokens) tokens.push(t.token);
        }
        if (tokens.length > 0) {
          await sendPushNotification(tokens, title, body, { type: "PROMOTION" });
        }
        break;
      }
    }
  }, { connection });

  console.log("[BullMQ] Workers initialized");
}
