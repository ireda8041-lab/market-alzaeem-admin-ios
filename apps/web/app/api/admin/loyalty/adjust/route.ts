import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import { createAuditLog } from "@/lib/audit";
import { getOrCreateWallet } from "@/lib/loyalty";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const { userId, balanceAdjust, pointsAdjust, reason } = await request.json();
    if (!userId) return errorResponse("User ID is required");

    const wallet = await getOrCreateWallet(userId);
    const newBalance = wallet.balance + (balanceAdjust || 0);
    const newPoints = wallet.points + (pointsAdjust || 0);

    if (newBalance < 0 || newPoints < 0) return errorResponse("Adjustment would result in negative balance");

    await prisma.$transaction([
      prisma.wallet.update({
        where: { id: wallet.id },
        data: { balance: newBalance, points: newPoints },
      }),
      prisma.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: "MANUAL_ADJUSTMENT",
          amount: balanceAdjust || 0,
          points: pointsAdjust || 0,
          balanceAfter: newBalance,
          pointsAfter: newPoints,
          description: reason || "Manual adjustment by admin",
        },
      }),
    ]);

    await createAuditLog("WALLET_ADJUSTED", "Wallet", String(wallet.id), user.id, null, { balanceAdjust, pointsAdjust, reason });

    return successResponse({ wallet: { ...wallet, balance: newBalance, points: newPoints } }, "Wallet adjusted");
  } catch (error) {
    return errorResponse("Failed to adjust wallet");
  }
}
