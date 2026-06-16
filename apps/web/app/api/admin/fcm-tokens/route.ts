import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "notifications.send")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "50");
    const skip = (page - 1) * limit;

    const [tokens, total, invalidCount] = await Promise.all([
      prisma.fcmToken.findMany({
        skip,
        take: limit,
        include: {
          user: { select: { id: true, name: true, phone: true, role: true } },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.fcmToken.count(),
      // Mark tokens older than 60 days as potentially invalid
      prisma.fcmToken.count({
        where: { updatedAt: { lt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) } },
      }),
    ]);

    return successResponse({
      tokens,
      invalidCount,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("FCM tokens fetch error:", error);
    return errorResponse("Failed to fetch FCM tokens");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "notifications.send")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const tokenId = searchParams.get("id");
    const clearInvalid = searchParams.get("clearInvalid");

    if (tokenId) {
      await prisma.fcmToken.delete({ where: { id: parseInt(tokenId) } });
      return successResponse(null, "Token removed");
    }

    if (clearInvalid === "true") {
      const result = await prisma.fcmToken.deleteMany({
        where: { updatedAt: { lt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) } },
      });
      return successResponse({ removed: result.count }, "Invalid tokens cleaned up");
    }

    return errorResponse("Token ID or clearInvalid parameter required");
  } catch (error) {
    console.error("FCM token delete error:", error);
    return errorResponse("Failed to remove token");
  }
}
