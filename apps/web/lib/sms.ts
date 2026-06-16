interface SmsProvider {
  send(phone: string, message: string): Promise<boolean>;
}

class TwilioProvider implements SmsProvider {
  private accountSid: string;
  private authToken: string;
  private fromNumber: string;

  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID || "";
    this.authToken = process.env.TWILIO_AUTH_TOKEN || "";
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || "";
  }

  async send(phone: string, message: string): Promise<boolean> {
    if (!this.accountSid || !this.authToken) return false;
    try {
      const url = `https://api.twilio.com/2010-04-01/Accounts/${this.accountSid}/Messages.json`;
      const body = new URLSearchParams({ To: phone, From: this.fromNumber, Body: message });
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `Basic ${Buffer.from(`${this.accountSid}:${this.authToken}`).toString("base64")}` },
        body,
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}

class InfobipProvider implements SmsProvider {
  private apiKey: string;
  private sender: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = process.env.INFOBIP_API_KEY || "";
    this.sender = process.env.INFOBIP_SENDER || "MarketAlZaeem";
    this.baseUrl = process.env.INFOBIP_BASE_URL || "https://api.infobip.com";
  }

  async send(phone: string, message: string): Promise<boolean> {
    if (!this.apiKey) return false;
    try {
      const url = `${this.baseUrl}/sms/2/text/advanced`;
      const res = await fetch(url, {
        method: "POST",
        headers: { Authorization: `App ${this.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [{ destinations: [{ to: phone }], from: this.sender, text: message }],
        }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }
}

let smsInstance: SmsProvider | null = null;

function getSmsProvider(): SmsProvider | null {
  if (smsInstance) return smsInstance;
  if (process.env.TWILIO_ACCOUNT_SID) {
    smsInstance = new TwilioProvider();
    return smsInstance;
  }
  if (process.env.INFOBIP_API_KEY) {
    smsInstance = new InfobipProvider();
    return smsInstance;
  }
  return null;
}

export async function sendSms(phone: string, message: string): Promise<boolean> {
  const provider = getSmsProvider();
  if (!provider) {
    console.log(`[SMS] No provider configured. Would send to ${phone}: ${message}`);
    return false;
  }
  return provider.send(phone, message);
}

export async function sendPasswordResetSms(phone: string, resetToken: string): Promise<boolean> {
  const message = `Your Market Al Zaeem password reset code: ${resetToken}. Valid for 1 hour.`;
  return sendSms(phone, message);
}
