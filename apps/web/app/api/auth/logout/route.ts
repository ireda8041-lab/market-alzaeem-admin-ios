import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearRefreshTokenCookie, clearAccessTokenCookie, getRefreshTokenFromCookie } from "@/lib/auth";
import { successResponse, errorResponse } from "@/lib/api-response";

export async function POST(request: NextRequest) {
  try {
    const token = await getRefreshTokenFromCookie();
    if (token) {
      await prisma.user.updateMany({
        where: { refreshToken: token },
        data: { refreshToken: null },
      });
    }

    await clearRefreshTokenCookie();
    await clearAccessTokenCookie();
    return successResponse(null, "Logged out successfully");
  } catch (error) {
    console.error("Logout error:", error);
    return errorResponse("Logout failed");
  }
}
