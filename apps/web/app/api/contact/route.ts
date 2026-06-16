import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse, validationErrorResponse } from "@/lib/api-response";
import { sendEmail } from "@/lib/email";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[\d\+\-\(\)\s]{7,20}$/;

export async function POST(request: NextRequest) {
  try {
    const { name, phone, email, subject, message } = await request.json();

    const errors: { field: string; message: string }[] = [];

    if (!name || name.trim().length < 2) {
      errors.push({ field: "name", message: "الاسم يجب أن يكون على الأقل حرفين" });
    }

    if (phone && !PHONE_REGEX.test(phone)) {
      errors.push({ field: "phone", message: "رقم الهاتف غير صالح" });
    }

    if (email && !EMAIL_REGEX.test(email)) {
      errors.push({ field: "email", message: "البريد الإلكتروني غير صالح" });
    }

    if (!message || message.trim().length < 10) {
      errors.push({ field: "message", message: "الرسالة يجب أن تكون على الأقل 10 أحرف" });
    }

    if (errors.length > 0) {
      return validationErrorResponse("بيانات غير صالحة", errors);
    }

    await prisma.contactMessage.create({
      data: {
        name: name.trim(),
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        subject: subject?.trim() || "",
        message: message.trim(),
      },
    });

    const adminEmail = process.env.ADMIN_EMAIL || process.env.EMAIL_FROM;
    if (adminEmail) {
      await sendEmail(
        adminEmail,
        `رسالة جديدة من ${name} - سوق الزعيم`,
        `
          <div dir="rtl" style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;padding:20px;">
            <h1 style="color:#059669">سوق الزعيم</h1>
            <h2>رسالة جديدة من نموذج الاتصال</h2>
            <table style="width:100%;border-collapse:collapse;margin-top:16px;">
              <tr><td style="padding:8px;border:1px solid #e5e7eb;font-weight:bold;">الاسم</td><td style="padding:8px;border:1px solid #e5e7eb;">${name}</td></tr>
              ${phone ? `<tr><td style="padding:8px;border:1px solid #e5e7eb;font-weight:bold;">الهاتف</td><td style="padding:8px;border:1px solid #e5e7eb;">${phone}</td></tr>` : ""}
              ${email ? `<tr><td style="padding:8px;border:1px solid #e5e7eb;font-weight:bold;">البريد</td><td style="padding:8px;border:1px solid #e5e7eb;">${email}</td></tr>` : ""}
              ${subject ? `<tr><td style="padding:8px;border:1px solid #e5e7eb;font-weight:bold;">الموضوع</td><td style="padding:8px;border:1px solid #e5e7eb;">${subject}</td></tr>` : ""}
              <tr><td style="padding:8px;border:1px solid #e5e7eb;font-weight:bold;">الرسالة</td><td style="padding:8px;border:1px solid #e5e7eb;">${message}</td></tr>
            </table>
          </div>
        `
      );
    }

    return successResponse({}, "تم إرسال رسالتك بنجاح ✓ سنتواصل معك قريباً");
  } catch {
    return errorResponse("حدث خطأ أثناء إرسال الرسالة");
  }
}
