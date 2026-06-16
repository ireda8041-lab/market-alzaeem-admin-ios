import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { getOrCreateWallet, redeemPoints } from "@/lib/loyalty";
import { createAuditLog } from "@/lib/audit";
import { z } from "zod";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  const wallet = await getOrCreateWallet(user.id);
  const stats = await prisma.walletTransaction.groupBy({
    by: ["type"],
    where: { walletId: wallet.id },
    _sum: { amount: true, points: true },
  });

  return successResponse({ wallet, stats });
}

const topUpSchema = z.object({
  amount: z.number().min(0.001, "المبلغ يجب أن يكون أكبر من صفر"),
  reference: z.string().optional(),
});

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = topUpSchema.safeParse(body);
    if (!validation.success) {
      return errorResponse("بيانات غير صالحة", "VALIDATION_ERROR", 422);
    }

    const { amount, reference } = validation.data;
    const wallet = await getOrCreateWallet(user.id);
    const newBalance = wallet.balance + amount;

    await prisma.$transaction(async (tx) => {
      await tx.wallet.update({
        where: { id: wallet.id },
        data: { balance: newBalance },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: "MANUAL_ADJUSTMENT",
          amount,
          points: 0,
          balanceAfter: newBalance,
          pointsAfter: wallet.points,
          description: reference || "إيداع في المحفظة",
          reference: reference || `TOPUP_${Date.now()}`,
          referenceType: "TOPUP",
        },
      });
    });

    await createAuditLog("WALLET_TOPUP", "Wallet", String(wallet.id), user.id,
      { balance: wallet.balance }, { balance: newBalance, amount }
    );

    return successResponse({ balance: newBalance }, "تم إيداع المبلغ في المحفظة");
  } catch (error) {
    console.error("Wallet top-up error:", error);
    return errorResponse("فشل إيداع المبلغ");
  }
}
