import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, unauthorizedResponse, serverErrorResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request: NextRequest) {
  const rl = await rateLimit(request, { maxRequests: 60 });
  if (!rl.allowed) {
    return serverErrorResponse("Too many requests");
  }

  const user = await getAuthUser(request);
  if (!user) {
    return unauthorizedResponse();
  }

  try {
    const wallet = await prisma.wallet.findUnique({ where: { userId: user.id } });
    const b2bProfile = await prisma.b2BProfile.findUnique({ where: { userId: user.id } });
    const unreadNotifications = await prisma.notification.count({ where: { userId: user.id, isRead: false } });

    return successResponse({
      user,
      permissions: user.role,
      wallet: wallet ? { balance: wallet.balance, points: wallet.points } : null,
      b2bProfile: b2bProfile ? {
        companyName: b2bProfile.companyName,
        creditLimit: b2bProfile.creditLimit,
        currentCreditUsed: b2bProfile.currentCreditUsed,
        customDiscount: b2bProfile.customDiscount,
        minOrderAmount: b2bProfile.minOrderAmount,
      } : null,
      unreadNotifications,
    });
  } catch (e) {
    console.error("Auth me error:", e);
    return serverErrorResponse();
  }
}
