import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  hashPassword,
  generateAccessToken,
  generateRefreshToken,
  setRefreshTokenCookie,
  setAccessTokenCookie,
} from "@/lib/auth";
import { successResponse, errorResponse, validationErrorResponse, serverErrorResponse } from "@/lib/api-response";
import { registerSchema } from "@/lib/validations";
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

  const validation = registerSchema.safeParse(body);
  if (!validation.success) {
    return validationErrorResponse("validation_error", validation.error.issues);
  }

  const { name, phone, email, password, customerType } = validation.data;

  let existingUser;
  try {
    existingUser = await prisma.user.findUnique({ where: { phone } });
  } catch (e) {
    console.error("DB error checking phone:", e instanceof Error ? e.message : e);
    return errorResponse("db_error", "INTERNAL_ERROR", 500);
  }
  if (existingUser) {
    return errorResponse("phone_exists", "PHONE_EXISTS", 409);
  }

  if (email) {
    let existingEmail;
    try {
      existingEmail = await prisma.user.findUnique({ where: { email } });
    } catch (e) {
      console.error("DB error checking email:", e instanceof Error ? e.message : e);
      return errorResponse("db_error", "INTERNAL_ERROR", 500);
    }
    if (existingEmail) {
      return errorResponse("email_exists", "EMAIL_EXISTS", 409);
    }
  }

  let hashedPassword: string;
  try {
    hashedPassword = await hashPassword(password);
  } catch (e) {
    console.error("Bcrypt hash error:", e instanceof Error ? e.message : e);
    return errorResponse("hash_error", "INTERNAL_ERROR", 500);
  }

  let user;
  try {
    user = await prisma.user.create({
      data: {
        name, phone, email,
        password: hashedPassword,
        customerType: customerType || "B2C",
        cart: { create: {} },
      },
      select: {
        id: true, name: true, phone: true, email: true,
        role: true, customerType: true, isApprovedB2B: true,
      },
    });
  } catch (e) {
    console.error("DB create user error:", e instanceof Error ? e.message : e);
    return errorResponse("db_create_error", "INTERNAL_ERROR", 500);
  }

  let accessToken: string, refreshToken: string;
  try {
    accessToken = generateAccessToken({ userId: user.id, role: user.role, branchId: null });
    refreshToken = generateRefreshToken({ userId: user.id, role: user.role, branchId: null });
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
    return errorResponse("db_update_error", "INTERNAL_ERROR", 500);
  }

  try {
    await setRefreshTokenCookie(refreshToken);
    await setAccessTokenCookie(accessToken);
  } catch (e) {
    console.error("Cookie error:", e instanceof Error ? e.message : e);
    return errorResponse("cookie_error", "INTERNAL_ERROR", 500);
  }

  return successResponse(
    { user, accessToken, refreshToken },
    "register_success",
    201
  );
}
