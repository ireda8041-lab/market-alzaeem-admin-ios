import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  comparePassword,
  generateAccessToken,
  generateRefreshToken,
  setRefreshTokenCookie,
  setAccessTokenCookie,
} from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse, serverErrorResponse } from "@/lib/api-response";
import { loginSchema } from "@/lib/validations";
import { checkAccountLocked } from "@/lib/account-lock";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const rl = await rateLimit(request, { windowMs: 60 * 1000, maxRequests: 5 });
  if (!rl.allowed) {
    return serverErrorResponse("محاولات كثيرة جداً. حاول بعد دقيقة.");
  }
  let body;
  try {
    body = await request.json();
  } catch {
    return errorResponse("Invalid JSON body", "VALIDATION_ERROR", 422);
  }

  const validation = loginSchema.safeParse(body);
  if (!validation.success) {
    return validationErrorResponse("validation_error", validation.error.issues);
  }

  const { phone, password } = validation.data;

  const lockStatus = await checkAccountLocked(phone);
  if (lockStatus.locked) {
    return errorResponse(
      `Account locked. Try again in ${lockStatus.remainingMinutes} minutes`,
      "ACCOUNT_LOCKED",
      429
    );
  }

  let user;
  try {
    user = await prisma.user.findUnique({
      where: { phone },
      select: {
        id: true, name: true, phone: true, email: true,
        password: true, role: true, customerType: true,
        isActive: true, isApprovedB2B: true, branchId: true,
      },
    });
  } catch (e) {
    const m = e instanceof Error ? e.message : "DB error";
    console.error("DB findUnique error:", m);
    return errorResponse("database_error", "INTERNAL_ERROR", 500);
  }

  if (!user) return unauthorizedResponse("invalid_credentials");
  if (!user.isActive) return errorResponse("account_inactive", "ACCOUNT_INACTIVE", 403);

  let isValid = false;
  try {
    isValid = await comparePassword(password, user.password);
  } catch (e) {
    console.error("Bcrypt compare error:", e instanceof Error ? e.message : e);
    return errorResponse("auth_error", "INTERNAL_ERROR", 500);
  }

  if (!isValid) return unauthorizedResponse("invalid_credentials");

  const tokenPayload = { userId: user.id, role: user.role, branchId: user.branchId };

  let accessToken: string, refreshToken: string;
  try {
    accessToken = generateAccessToken(tokenPayload);
    refreshToken = generateRefreshToken(tokenPayload);
  } catch (e) {
    console.error("JWT error:", e instanceof Error ? e.message : e);
    return errorResponse("token_error", "INTERNAL_ERROR", 500);
  }

  try {
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken },
    });
  } catch (e) {
    console.error("Update refresh token error:", e instanceof Error ? e.message : e);
    return errorResponse("db_error", "INTERNAL_ERROR", 500);
  }

  try {
    await setRefreshTokenCookie(refreshToken);
    await setAccessTokenCookie(accessToken);
  } catch (e) {
    console.error("Cookie error:", e instanceof Error ? e.message : e);
    return errorResponse("cookie_error", "INTERNAL_ERROR", 500);
  }

  const { password: _, ...userWithoutPassword } = user;

  return successResponse(
    { user: userWithoutPassword, accessToken, refreshToken },
    "login_successful"
  );
}
