import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const { email, name } = await request.json();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return errorResponse("البريد الإلكتروني غير صالح");
    }

    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { email },
    });

    if (existing) {
      if (!existing.isActive) {
        await prisma.newsletterSubscriber.update({
          where: { email },
          data: { isActive: true, name: name || existing.name },
        });
        return successResponse({}, "تم إعادة تفعيل الاشتراك ✓");
      }
      return successResponse({}, "أنت مشترك بالفعل ✓");
    }

    await prisma.newsletterSubscriber.create({
      data: { email, name: name || null },
    });

    return successResponse({}, "تم الاشتراك في النشرة البريدية ✓");
  } catch {
    return errorResponse("حدث خطأ أثناء الاشتراك");
  }
}
