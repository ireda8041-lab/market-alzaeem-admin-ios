import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse, validationErrorResponse } from "@/lib/api-response";
import { sendPasswordResetSms } from "@/lib/sms";
import { z } from "zod";

const forgotSchema = z.object({
  phone: z.string().min(1, "Phone is required"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = forgotSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { phone } = validation.data;
    const user = await prisma.user.findUnique({
      where: { phone },
      select: { id: true, email: true },
    });

    if (!user) {
      return successResponse(null, "If account exists, reset instructions have been sent");
    }

    const crypto = await import("crypto");
    const resetToken = crypto.randomInt(100000, 999999).toString();
    const resetTokenExpires = new Date(Date.now() + 3600000);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        resetToken,
        resetTokenExpires,
      },
    });

    await sendPasswordResetSms(phone, resetToken);

    return successResponse(null, "If account exists, reset instructions have been sent");
  } catch (error) {
    console.error("Forgot password error:", error);
    return errorResponse("Failed to process request");
  }
}
