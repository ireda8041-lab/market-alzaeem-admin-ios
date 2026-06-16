import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { successResponse, errorResponse, validationErrorResponse } from "@/lib/api-response";
import { z } from "zod";

const resetSchema = z.object({
  phone: z.string().min(1, "Phone is required"),
  token: z.string().min(1, "Reset token is required"),
  newPassword: z.string().min(6, "Password must be at least 6 characters"),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validation = resetSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { phone, token, newPassword } = validation.data;

    const user = await prisma.user.findUnique({ where: { phone } });
    if (!user) {
      return errorResponse("Invalid reset request", "INVALID_RESET");
    }

    if (!user.resetToken || user.resetToken !== token) {
      return errorResponse("Invalid or expired reset token", "INVALID_TOKEN");
    }

    if (!user.resetTokenExpires || user.resetTokenExpires < new Date()) {
      return errorResponse("Reset token has expired", "TOKEN_EXPIRED");
    }

    const hashedPassword = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        refreshToken: null,
        resetToken: null,
        resetTokenExpires: null,
      },
    });

    return successResponse(null, "Password reset successfully. Please login with new password.");
  } catch (error) {
    console.error("Reset password error:", error);
    return errorResponse("Failed to reset password");
  }
}
