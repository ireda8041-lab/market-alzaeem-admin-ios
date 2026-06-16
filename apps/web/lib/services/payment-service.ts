import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { getOrCreateWallet } from "@/lib/loyalty";
import { createAuditLog } from "@/lib/audit";

export interface PaymentIntentRequest {
  amount: number;
  currency: string;
  orderId: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  description: string;
  paymentMethod: string;
  callbackUrl: string;
  cancelUrl: string;
}

export interface PaymentIntentResult {
  success: boolean;
  transactionId?: string;
  redirectUrl?: string;
  paymentStatus: string;
  error?: string;
}

export interface PaymentConfirmRequest {
  transactionId: string;
  orderId: number;
  gateway?: string;
  status?: string;
}

export interface PaymentRefundRequest {
  transactionId: string;
  amount?: number;
  gateway?: string;
}

interface PaymentGatewayConfig {
  apiKey: string;
  secretKey?: string;
  baseUrl: string;
  webhookSecret: string;
}

function getGatewayConfig(gateway: string): PaymentGatewayConfig {
  const prefix = gateway.toUpperCase();
  return {
    apiKey: process.env[`${prefix}_API_KEY`] || "",
    secretKey: process.env[`${prefix}_SECRET_KEY`],
    baseUrl: process.env[`${prefix}_BASE_URL`] || `https://api.${gateway}.com`,
    webhookSecret: process.env[`${prefix}_WEBHOOK_SECRET`] || "",
  };
}

async function createTapPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult> {
  const config = getGatewayConfig("tap");
  if (!config.apiKey) {
    return mockPaymentIntent(req, "tap");
  }

  try {
    const response = await fetch(`${config.baseUrl}/v2/charges`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: req.amount,
        currency: req.currency,
        threeDSecure: true,
        save_card: false,
        description: req.description,
        reference: { transaction: `order_${req.orderNumber}`, order: req.orderId },
        source: { id: "src_all" },
        post: { url: req.callbackUrl },
        redirect: { url: req.callbackUrl },
        customer: {
          first_name: req.customerName,
          phone: { country_code: "20", number: req.customerPhone },
          email: req.customerEmail || `${req.customerPhone}@elzaeem.com`,
        },
      }),
    });

    const data = await response.json();
    if (data.id) {
      return { success: true, transactionId: data.id, redirectUrl: data.transaction?.url, paymentStatus: "UNPAID" };
    }
    return { success: false, error: data.errors?.[0]?.description || "فشلت عملية الدفع", paymentStatus: "FAILED" };
  } catch {
    return { success: false, error: "خطأ في بوابة الدفع", paymentStatus: "FAILED" };
  }
}

async function createMoyasarPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult> {
  const config = getGatewayConfig("moyasar");
  if (!config.apiKey) {
    return mockPaymentIntent(req, "moyasar");
  }

  try {
    const auth = Buffer.from(`${config.apiKey}:`).toString("base64");
    const response = await fetch(`${config.baseUrl}/v1/invoices`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: Math.round(req.amount * 100),
        currency: req.currency,
        description: req.description,
        callback_url: req.callbackUrl,
        metadata: { order_id: req.orderId, order_number: req.orderNumber },
      }),
    });

    const data = await response.json();
    if (data.id) {
      return { success: true, transactionId: data.id, redirectUrl: data.url, paymentStatus: "UNPAID" };
    }
    return { success: false, error: data.message || "فشلت عملية الدفع", paymentStatus: "FAILED" };
  } catch {
    return { success: false, error: "خطأ في بوابة الدفع", paymentStatus: "FAILED" };
  }
}

function mockPaymentIntent(req: PaymentIntentRequest, gateway: string): PaymentIntentResult {
  const mockId = `${gateway}_mock_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  return {
    success: true,
    transactionId: mockId,
    redirectUrl: `${req.callbackUrl}?transaction_id=${mockId}&order_id=${req.orderId}`,
    paymentStatus: "UNPAID",
  };
}

async function processWalletPayment(userId: number, amount: number, orderId: number, orderNumber: string): Promise<PaymentIntentResult> {
  const wallet = await getOrCreateWallet(userId);
  if (wallet.balance < amount) {
    return { success: false, error: "رصيد المحفظة غير كافٍ", paymentStatus: "FAILED" };
  }

  const newBalance = wallet.balance - amount;

  await prisma.$transaction(async (tx) => {
    await tx.wallet.update({
      where: { id: wallet.id },
      data: { balance: newBalance },
    });

    await tx.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: "MANUAL_ADJUSTMENT",
        amount: -amount,
        points: 0,
        balanceAfter: newBalance,
        pointsAfter: wallet.points,
        description: `دفع للطلب #${orderNumber}`,
        reference: `ORDER_${orderNumber}`,
        referenceType: "ORDER",
        referenceId: orderId,
      },
    });

    await tx.order.update({
      where: { id: orderId },
      data: { paymentStatus: "PAID" },
    });

    await tx.payment.create({
      data: {
        orderId,
        amount,
        method: "WALLET",
        status: "PAID",
        transactionId: `wallet_${Date.now()}`,
      },
    });

    await tx.orderStatusHistory.create({
      data: {
        orderId,
        status: "PENDING",
        note: `تم الدفع عبر المحفظة (طلب #${orderNumber})`,
      },
    });
  });

  await createAuditLog("WALLET_PAYMENT", "Order", String(orderId), userId,
    null, { amount, orderNumber }
  );

  return { success: true, transactionId: `wallet_${Date.now()}`, paymentStatus: "PAID" };
}

export async function createPaymentIntent(req: PaymentIntentRequest): Promise<PaymentIntentResult> {
  switch (req.paymentMethod) {
    case "CARD": {
      const preferredGateway = process.env.PREFERRED_GATEWAY || "tap";
      if (preferredGateway === "moyasar") {
        return createMoyasarPaymentIntent(req);
      }
      return createTapPaymentIntent(req);
    }

    case "COD":
      return {
        success: true,
        transactionId: `cod_${Date.now()}`,
        paymentStatus: "UNPAID",
      };

    case "WALLET":
      return { success: false, error: "يتطلب معرف المستخدم لمعالجة الدفع بالمحفظة", paymentStatus: "FAILED" };

    case "BANK_TRANSFER":
      return {
        success: true,
        transactionId: `bank_${Date.now()}`,
        paymentStatus: "UNPAID",
      };

    default:
      return { success: false, error: "طريقة دفع غير مدعومة", paymentStatus: "FAILED" };
  }
}

export async function createWalletPayment(
  userId: number,
  amount: number,
  orderId: number,
  orderNumber: string
): Promise<PaymentIntentResult> {
  return processWalletPayment(userId, amount, orderId, orderNumber);
}

export async function confirmPayment(req: PaymentConfirmRequest): Promise<PaymentIntentResult> {
  try {
    const order = await prisma.order.findUnique({ where: { id: req.orderId } });
    if (!order) {
      return { success: false, error: "الطلب غير موجود", paymentStatus: "FAILED" };
    }

    const newStatus = req.status === "PAID" ? "PAID" : "FAILED";

    await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: req.orderId },
        data: { paymentStatus: newStatus },
      });

      await tx.payment.create({
        data: {
          orderId: req.orderId,
          amount: order.totalAmount,
          method: order.paymentMethod,
          status: newStatus,
          transactionId: req.transactionId,
          note: newStatus === "PAID" ? "تم تأكيد الدفع" : "فشل الدفع",
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: req.orderId,
          status: order.status,
          note: newStatus === "PAID"
            ? `تم تأكيد الدفع (المعاملة: ${req.transactionId})`
            : `فشل الدفع (المعاملة: ${req.transactionId})`,
        },
      });
    });

    await createAuditLog(
      newStatus === "PAID" ? "PAYMENT_CONFIRMED" : "PAYMENT_FAILED",
      "Order",
      String(req.orderId),
      null,
      { transactionId: req.transactionId },
      { paymentStatus: newStatus }
    );

    return { success: true, transactionId: req.transactionId, paymentStatus: newStatus };
  } catch (error) {
    return { success: false, error: "فشل تأكيد الدفع", paymentStatus: "FAILED" };
  }
}

export async function processRefund(req: PaymentRefundRequest): Promise<PaymentIntentResult> {
  const gateway = req.gateway || process.env.PREFERRED_GATEWAY || "tap";
  const config = getGatewayConfig(gateway);

  if (!config.apiKey) {
    return { success: false, error: "بوابة الدفع غير مهيأة", paymentStatus: "FAILED" };
  }

  try {
    let response: Response;

    if (gateway === "moyasar") {
      const auth = Buffer.from(`${config.apiKey}:`).toString("base64");
      response = await fetch(`${config.baseUrl}/v1/invoices/${req.transactionId}/refund`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(req.amount ? { amount: Math.round(req.amount * 100) } : {}),
      });
    } else {
      response = await fetch(`${config.baseUrl}/v2/charges/${req.transactionId}/refund`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(req.amount ? { amount: req.amount } : {}),
      });
    }

    const data = await response.json();
    if (data.id) {
      return { success: true, transactionId: data.id, paymentStatus: "REFUNDED" };
    }
    return { success: false, error: "فشل الاسترداد", paymentStatus: "FAILED" };
  } catch {
    return { success: false, error: "خطأ في عملية الاسترداد", paymentStatus: "FAILED" };
  }
}

export function verifyWebhookSignature(gateway: string, rawBody: string, signature: string): boolean {
  if (gateway === "moyasar") {
    const config = getGatewayConfig("moyasar");
    if (!config.webhookSecret) return false;
    const expected = crypto.createHmac("sha256", config.webhookSecret).update(rawBody).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  }

  const config = getGatewayConfig("tap");
  if (!config.webhookSecret) return false;
  return signature === config.webhookSecret;
}

export async function getAvailablePaymentMethods(userId?: number): Promise<{
  methods: Array<{ id: string; name: string; description: string; icon?: string }>;
  walletBalance?: number;
  walletPoints?: number;
  providers: string[];
}> {
  const methods = [
    { id: "CASH_ON_DELIVERY", name: "الدفع عند الاستلام", description: "ادفع نقداً عند استلام الطلب" },
    { id: "CARD", name: "بطاقة ائتمان / خصم", description: "ادفع عبر بطاقة بنكية" },
    { id: "BANK_TRANSFER", name: "تحويل بنكي", description: "ادفع عبر التحويل البنكي مع إرفاق إيصال" },
  ];

  const providers: string[] = [];
  if (process.env.TAP_API_KEY) providers.push("tap");
  if (process.env.MOYASAR_API_KEY) providers.push("moyasar");

  let walletBalance: number | undefined;
  let walletPoints: number | undefined;

  if (userId) {
    const wallet = await getOrCreateWallet(userId);
    walletBalance = wallet.balance;
    walletPoints = wallet.points;
    methods.push({
      id: "WALLET",
      name: "محفظتي",
      description: `رصيدك الحالي: ${walletBalance.toFixed(3)} د.ك`,
    });
  }

  if (process.env.CREDIT_ENABLED === "true") {
    methods.push({
      id: "CREDIT",
      name: "رصيد آجل",
      description: "لعملاء B2B المعتمدين - سداد لاحق",
    });
  }

  return { methods, walletBalance, walletPoints, providers };
}
