import { prisma } from "@/lib/prisma";
import { sendPushNotification } from "@/lib/firebase";
import { eventBus, REALTIME_EVENTS } from "@/lib/realtime/event-bus";
import { emitToWSServer } from "@/lib/realtime/emit-remote";

function getAdminRoles(): string[] {
  return ["SUPER_ADMIN", "ADMIN", "MANAGER", "BRANCH_MANAGER", "INVENTORY_MANAGER", "ACCOUNTANT"];
}

export async function triggerLowStockNotification(productName: string, branchName: string) {
  const adminRoles = getAdminRoles();
  const admins = await prisma.user.findMany({
    where: { role: { in: adminRoles as never }, isActive: true },
    include: { fcmTokens: true },
  });

  const title = "تنبيه عجز بضاعة";
  const body = `المنتج "${productName}" في ${branchName} وصل لنقطة إعادة الطلب`;

  const allTokens = admins.flatMap(a => a.fcmTokens.map(t => t.token));
  if (allTokens.length > 0) {
    await sendPushNotification(allTokens, title, body, { type: "LOW_STOCK", productName, branchName });
  }

  let created;
  if (admins.length > 0) {
    const records = admins.map(a => ({
      title, body, type: "LOW_STOCK" as const, userId: a.id, data: { productName, branchName },
    }));
    await prisma.notification.createMany({ data: records });
    created = records;
  }

  if (admins.length > 0) {
    const ev = { event: REALTIME_EVENTS.INVENTORY_LOW, data: { productName, branchName }, channel: "admin" as const };
    eventBus.emit(ev);
    emitToWSServer(ev);
  }

  return created;
}

export async function triggerFinancialSettlement(agentName: string, amount: number) {
  const adminRoles = getAdminRoles();
  const admins = await prisma.user.findMany({
    where: { role: { in: adminRoles as never }, isActive: true },
    include: { fcmTokens: true },
  });

  const title = "تسوية عهدة";
  const body = `${agentName} قام بتسوية عهدة بقيمة ${amount.toLocaleString("ar-EG")} ج.م`;

  const allTokens = admins.flatMap(a => a.fcmTokens.map(t => t.token));
  if (allTokens.length > 0) {
    await sendPushNotification(allTokens, title, body, { type: "FINANCIAL_SETTLEMENT", agentName, amount: String(amount) });
  }

  let created;
  if (admins.length > 0) {
    const records = admins.map(a => ({
      title, body, type: "FINANCIAL_SETTLEMENT" as const, userId: a.id, data: { agentName, amount },
    }));
    await prisma.notification.createMany({ data: records });
    created = records;
  }

  if (admins.length > 0) {
    const ev = { event: "financial.settlement", data: { agentName, amount }, channel: "admin" as const };
    eventBus.emit(ev);
    emitToWSServer(ev);
  }

  return created;
}

export async function triggerSupplierBill(supplierName: string, amount: number) {
  const adminRoles = getAdminRoles();
  const admins = await prisma.user.findMany({
    where: { role: { in: adminRoles as never }, isActive: true },
    include: { fcmTokens: true },
  });

  const title = "فاتورة مورد";
  const body = `فاتورة مستحقة من ${supplierName} بقيمة ${amount.toLocaleString("ar-EG")} ج.م`;

  const allTokens = admins.flatMap(a => a.fcmTokens.map(t => t.token));
  if (allTokens.length > 0) {
    await sendPushNotification(allTokens, title, body, { type: "SUPPLIER_BILL", supplierName, amount: String(amount) });
  }

  let created;
  if (admins.length > 0) {
    const records = admins.map(a => ({
      title, body, type: "SUPPLIER_BILL" as const, userId: a.id, data: { supplierName, amount },
    }));
    await prisma.notification.createMany({ data: records });
    created = records;
  }

  if (admins.length > 0) {
    const ev = { event: "supplier.bill", data: { supplierName, amount }, channel: "admin" as const };
    eventBus.emit(ev);
    emitToWSServer(ev);
  }

  return created;
}
