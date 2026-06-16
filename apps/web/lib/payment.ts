import crypto from "crypto";

export interface PaymentGatewayConfig {
  apiKey: string;
  secretKey?: string;
  baseUrl: string;
  webhookSecret: string;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  orderId: number;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  description: string;
  callbackUrl: string;
  cancelUrl: string;
}

export interface PaymentResponse {
  success: boolean;
  transactionId?: string;
  redirectUrl?: string;
  error?: string;
}

export interface PaymentWebhookEvent {
  gateway: string;
  transactionId: string;
  status: "PAID" | "FAILED" | "REFUNDED";
  amount: number;
  currency: string;
  metadata: Record<string, unknown>;
  rawBody: string;
  signature: string;
}

abstract class PaymentGateway {
  protected config: PaymentGatewayConfig;

  constructor(config: PaymentGatewayConfig) {
    this.config = config;
  }

  abstract createPayment(request: PaymentRequest): Promise<PaymentResponse>;
  abstract verifyWebhook(event: PaymentWebhookEvent): boolean;
  abstract refund(transactionId: string, amount?: number): Promise<PaymentResponse>;
}

export class TapPaymentGateway extends PaymentGateway {
  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      const response = await fetch(`${this.config.baseUrl}/v2/charges`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: request.amount,
          currency: request.currency,
          threeDSecure: true,
          save_card: false,
          description: request.description,
          reference: { transaction: `order_${request.orderNumber}`, order: request.orderId },
          source: { id: "src_all" },
          post: { url: request.callbackUrl },
          redirect: { url: request.callbackUrl },
          customer: {
            first_name: request.customerName,
            phone: { country_code: "20", number: request.customerPhone },
            email: request.customerEmail || `${request.customerPhone}@elzaeem.com`,
          },
        }),
      });

      const data = await response.json();
      if (data.id) {
        return { success: true, transactionId: data.id, redirectUrl: data.transaction?.url };
      }
      return { success: false, error: data.errors?.[0]?.description || "Payment failed" };
    } catch (error) {
      return { success: false, error: "Payment gateway error" };
    }
  }

  verifyWebhook(event: PaymentWebhookEvent): boolean {
    const expected = crypto.createHmac("sha256", this.config.webhookSecret).update(event.rawBody).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(event.signature), Buffer.from(expected));
  }

  async refund(transactionId: string, amount?: number): Promise<PaymentResponse> {
    try {
      const response = await fetch(`${this.config.baseUrl}/v2/charges/${transactionId}/refund`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.config.apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(amount ? { amount } : {}),
      });
      const data = await response.json();
      return data.id ? { success: true, transactionId: data.id } : { success: false, error: "Refund failed" };
    } catch {
      return { success: false, error: "Refund error" };
    }
  }
}

export class MoyasarPaymentGateway extends PaymentGateway {
  async createPayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      const auth = btoa(`${this.config.apiKey}:`);
      const response = await fetch(`${this.config.baseUrl}/v1/invoices`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: Math.round(request.amount * 100),
          currency: request.currency,
          description: request.description,
          callback_url: request.callbackUrl,
          metadata: { order_id: request.orderId, order_number: request.orderNumber },
        }),
      });

      const data = await response.json();
      if (data.id) {
        return { success: true, transactionId: data.id, redirectUrl: data.url };
      }
      return { success: false, error: data.message || "Payment failed" };
    } catch {
      return { success: false, error: "Payment gateway error" };
    }
  }

  verifyWebhook(event: PaymentWebhookEvent): boolean {
    const expected = crypto.createHmac("sha256", this.config.webhookSecret).update(event.rawBody).digest("hex");
    return event.signature === expected;
  }

  async refund(transactionId: string, amount?: number): Promise<PaymentResponse> {
    try {
      const auth = btoa(`${this.config.apiKey}:`);
      const response = await fetch(`${this.config.baseUrl}/v1/invoices/${transactionId}/refund`, {
        method: "POST",
        headers: {
          Authorization: `Basic ${auth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(amount ? { amount: Math.round(amount * 100) } : {}),
      });
      const data = await response.json();
      return data.id ? { success: true, transactionId: data.id } : { success: false, error: "Refund failed" };
    } catch {
      return { success: false, error: "Refund error" };
    }
  }
}

export function getPaymentGateway(gateway: string = "tap"): PaymentGateway {
  const config: PaymentGatewayConfig = {
    apiKey: process.env[`${gateway.toUpperCase()}_API_KEY`] || "",
    secretKey: process.env[`${gateway.toUpperCase()}_SECRET_KEY`],
    baseUrl: process.env[`${gateway.toUpperCase()}_BASE_URL`] || `https://api.${gateway}.com`,
    webhookSecret: process.env[`${gateway.toUpperCase()}_WEBHOOK_SECRET`] || "",
  };

  switch (gateway) {
    case "tap":
      return new TapPaymentGateway(config);
    case "moyasar":
      return new MoyasarPaymentGateway(config);
    default:
      throw new Error(`Unsupported payment gateway: ${gateway}`);
  }
}
