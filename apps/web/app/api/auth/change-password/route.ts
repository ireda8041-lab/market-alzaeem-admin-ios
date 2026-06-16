import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, comparePassword, hashPassword } from "@/lib/auth";
import { successResponse, unauthorizedResponse, errorResponse, validationErrorResponse } from "@/lib/api-response";
import { changePasswordSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = changePasswordSchema.safeParse(body);
    if (!validation.success) {
      return validationErrorResponse("Validation failed", validation.error.issues);
    }

    const { currentPassword, newPassword } = validation.data;
    const dbUser = await prisma.user.findUnique({ where: { id: user.id }, select: { password: true } });
    if (!dbUser) return errorResponse("User not found");

    const isValid = await comparePassword(currentPassword, dbUser.password);
    if (!isValid) {
      return errorResponse("Current password is incorrect", "INVALID_PASSWORD");
    }

    const hashed = await hashPassword(newPassword);
    await prisma.user.update({ where: { id: user.id }, data: { password: hashed } });

    return successResponse(null, "Password changed successfully");
  } catch (error) {
    console.error("Change password error:", error);
    return errorResponse("Failed to change password");
  }
}
