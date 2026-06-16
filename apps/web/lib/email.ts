interface EmailProvider {
  send(to: string, subject: string, html: string): Promise<boolean>;
}

class ResendProvider implements EmailProvider {
  private apiKey: string;
  private from: string;

  constructor() {
    this.apiKey = process.env.RESEND_API_KEY || "";
    this.from = process.env.EMAIL_FROM || "noreply@marketalzaeem.com";
  }

  async send(to: string, subject: string, html: string): Promise<boolean> {
    if (!this.apiKey) return false;
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: this.from, to, subject, html }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}

class SmtpProvider implements EmailProvider {
  private host: string;
  private port: number;
  private user: string;
  private pass: string;

  constructor() {
    this.host = process.env.SMTP_HOST || "";
    this.port = parseInt(process.env.SMTP_PORT || "587");
    this.user = process.env.SMTP_USER || "";
    this.pass = process.env.SMTP_PASS || "";
  }

  async send(to: string, subject: string, html: string): Promise<boolean> {
    if (!this.host) return false;
    try {
      const nodemailer = await import("nodemailer");
      const transport = nodemailer.default.createTransport({ host: this.host, port: this.port, auth: { user: this.user, pass: this.pass } });
      await transport.sendMail({ from: process.env.EMAIL_FROM || "noreply@marketalzaeem.com", to, subject, html });
      return true;
    } catch {
      return false;
    }
  }
}

let emailInstance: EmailProvider | null = null;

function getProvider(): EmailProvider | null {
  if (emailInstance) return emailInstance;
  if (process.env.RESEND_API_KEY) { emailInstance = new ResendProvider(); return emailInstance; }
  if (process.env.SMTP_HOST) { emailInstance = new SmtpProvider(); return emailInstance; }
  return null;
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const provider = getProvider();
  if (!provider) { console.log(`[Email] No provider. Would send to ${to}: ${subject}`); return false; }
  return provider.send(to, subject, html);
}

export async function sendPasswordResetEmail(email: string, resetToken: string): Promise<boolean> {
  return sendEmail(email, "إعادة تعيين كلمة المرور - سوق الزعيم", `
    <div dir="rtl" style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:20px;">
      <h1 style="color:#059669">سوق الزعيم</h1>
      <p>كود إعادة تعيين كلمة المرور بتاعك:</p>
      <div style="font-size:32px;font-weight:bold;color:#059669;padding:20px;background:#f0fdf4;border-radius:8px;text-align:center;letter-spacing:4px;">${resetToken}</div>
      <p style="color:#6b7280;font-size:14px;">الكود صالح لمدة ساعة.</p>
    </div>
  `);
}

export async function sendOrderConfirmationEmail(email: string, orderNumber: string, total: number): Promise<boolean> {
  return sendEmail(email, `تم تأكيد الطلب - ${orderNumber}`, `
    <div dir="rtl" style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:20px;">
      <h1 style="color:#059669">سوق الزعيم</h1>
      <h2>تم تأكيد الطلب!</h2>
      <p>رقم الطلب: <strong>${orderNumber}</strong></p>
      <p>الإجمالي: <strong>${total.toFixed(2)} ج.م</strong></p>
      <p style="margin-top:20px;">هنتواصل معاك لما حالة الطلب تتغير.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />
      <p style="color:#6b7280;font-size:12px;text-align:center;">سوق الزعيم - كل المنتجات الطازجة والمواد البقالة</p>
    </div>
  `);
}

export async function sendOrderStatusEmail(email: string, orderNumber: string, status: string, statusLabel: string): Promise<boolean> {
  const statusColors: Record<string, string> = {
    ACCEPTED: "#2563eb",
    PREPARING: "#7c3aed",
    READY: "#0d9488",
    OUT_FOR_DELIVERY: "#9333ea",
    DELIVERED: "#059669",
    CANCELLED: "#dc2626",
    REJECTED: "#dc2626",
    RETURNED: "#ea580c",
  };
  const color = statusColors[status] || "#059669";
  const icons: Record<string, string> = {
    ACCEPTED: "&#x2705;",
    PREPARING: "&#x1F9F1;",
    READY: "&#x1F381;",
    OUT_FOR_DELIVERY: "&#x1F69A;",
    DELIVERED: "&#x1F389;",
    CANCELLED: "&#x274C;",
    REJECTED: "&#x274C;",
    RETURNED: "&#x1F504;",
  };
  const icon = icons[status] || "&#x1F514;";
  return sendEmail(email, `تحديث حالة الطلب - ${orderNumber}`, `
    <div dir="rtl" style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:20px;">
      <h1 style="color:#059669">سوق الزعيم</h1>
      <h2>${icon} تحديث حالة الطلب</h2>
      <p style="margin-top:16px;">طلبك #${orderNumber}:</p>
      <div style="padding:16px;background:#f9fafb;border-radius:8px;margin-top:12px;border-right:4px solid ${color};">
        <span style="font-size:18px;font-weight:bold;color:${color};">${statusLabel}</span>
      </div>
      <p style="margin-top:16px;">تابع طلبك لحظة بلحظة من صفحة تتبع الطلب.</p>
      <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;" />
      <p style="color:#6b7280;font-size:12px;text-align:center;">سوق الزعيم - كل المنتجات الطازجة والمواد البقالة</p>
    </div>
  `);
}
