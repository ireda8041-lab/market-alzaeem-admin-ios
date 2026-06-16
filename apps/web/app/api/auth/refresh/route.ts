import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  verifyRefreshToken,
  generateAccessToken,
  generateRefreshToken,
  setRefreshTokenCookie,
  setAccessTokenCookie,
  clearRefreshTokenCookie,
  clearAccessTokenCookie,
  getRefreshTokenFromCookie,
} from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    let token = await getRefreshTokenFromCookie();

    if (!token) {
      const body = await request.json().catch(() => ({}));
      token = body.refreshToken;
    }

    if (!token) {
      return unauthorizedResponse("Refresh token not provided");
    }

    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch {
      await clearRefreshTokenCookie();
      await clearAccessTokenCookie();
      return unauthorizedResponse("Invalid or expired refresh token");
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: { id: true, role: true, branchId: true, refreshToken: true, isActive: true },
    });

    if (!user || !user.isActive || user.refreshToken !== token) {
      await clearRefreshTokenCookie();
      await clearAccessTokenCookie();
      return unauthorizedResponse("Invalid refresh token");
    }

    const tokenPayload = {
      userId: user.id,
      role: user.role,
      branchId: user.branchId,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const newRefreshToken = generateRefreshToken(tokenPayload);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: newRefreshToken },
    });

    await setRefreshTokenCookie(newRefreshToken);
    await setAccessTokenCookie(accessToken);

    return successResponse({ accessToken, refreshToken: newRefreshToken }, "Token refreshed");
  } catch (error) {
    console.error("Refresh error:", error);
    return errorResponse("Token refresh failed");
  }
}
