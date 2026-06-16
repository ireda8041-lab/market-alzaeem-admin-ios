import { prisma } from "@/lib/prisma";
import { VipTier, WalletTransactionType } from "@prisma/client";

export const TIER_THRESHOLDS: Record<VipTier, number> = {
  BRONZE: 0,
  SILVER: 500,
  GOLD: 2000,
  PLATINUM: 5000,
};

export const TIER_CASHBACK_RATES: Record<VipTier, number> = {
  BRONZE: 0.005,
  SILVER: 0.01,
  GOLD: 0.02,
  PLATINUM: 0.035,
};

export const TIER_POINTS_MULTIPLIER: Record<VipTier, number> = {
  BRONZE: 1,
  SILVER: 1.25,
  GOLD: 1.5,
  PLATINUM: 2,
};

export const POINTS_PER_EGP = 10;

export async function getOrCreateWallet(userId: number) {
  let wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) {
    wallet = await prisma.wallet.create({
      data: { userId, balance: 0, points: 0, lifetimePoints: 0, tier: "BRONZE" },
    });
  }
  return wallet;
}

export async function awardOrderPoints(orderId: number) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { user: true },
  });
  if (!order || order.status !== "DELIVERED") return;

  const wallet = await getOrCreateWallet(order.userId);
  const pointsEarned = Math.floor(order.totalAmount * POINTS_PER_EGP * TIER_POINTS_MULTIPLIER[wallet.tier]);
  const cashbackAmount = order.totalAmount * TIER_CASHBACK_RATES[wallet.tier];

  const newPoints = wallet.points + pointsEarned;
  const newBalance = wallet.balance + cashbackAmount;
  const newLifetimePoints = wallet.lifetimePoints + pointsEarned;

  const newTier = calculateTier(newLifetimePoints);

  await prisma.$transaction([
    prisma.wallet.update({
      where: { id: wallet.id },
      data: { points: newPoints, balance: newBalance, lifetimePoints: newLifetimePoints, tier: newTier },
    }),
    prisma.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: "ORDER_CASHBACK",
        amount: cashbackAmount,
        points: pointsEarned,
        balanceAfter: newBalance,
        pointsAfter: newPoints,
        description: `Cashback + points for order #${order.orderNumber}`,
        reference: `ORDER_${order.orderNumber}`,
        referenceType: "ORDER",
        referenceId: order.id,
      },
    }),
  ]);
}

export async function redeemPoints(userId: number, pointsToRedeem: number) {
  const wallet = await getOrCreateWallet(userId);
  if (wallet.points < pointsToRedeem) {
    throw new Error("Insufficient points");
  }

  const discountAmount = pointsToRedeem / POINTS_PER_EGP;
  const newPoints = wallet.points - pointsToRedeem;

  await prisma.$transaction([
    prisma.wallet.update({
      where: { id: wallet.id },
      data: { points: newPoints },
    }),
    prisma.walletTransaction.create({
      data: {
        walletId: wallet.id,
        type: "POINTS_REDEEM",
        points: -pointsToRedeem,
        amount: 0,
        balanceAfter: wallet.balance,
        pointsAfter: newPoints,
        description: `Redeemed ${pointsToRedeem} points for ${discountAmount.toFixed(3)} KWD discount`,
      },
    }),
  ]);

  return discountAmount;
}

export async function processReferralReward(referralCode: string, newUserId: number) {
  const referral = await prisma.referral.findUnique({ where: { code: referralCode } });
  if (!referral || referral.isRedeemed) return null;
  if (referral.maxUses && referral.usedCount >= referral.maxUses) return null;

  const referrerWallet = await getOrCreateWallet(referral.referrerId);
  const rewardPoints = referral.rewardValue;

  const newPoints = referrerWallet.points + rewardPoints;
  const newLifetime = referrerWallet.lifetimePoints + rewardPoints;
  const newTier = calculateTier(newLifetime);

  await prisma.$transaction([
    prisma.wallet.update({
      where: { id: referrerWallet.id },
      data: { points: newPoints, lifetimePoints: newLifetime, tier: newTier },
    }),
    prisma.walletTransaction.create({
      data: {
        walletId: referrerWallet.id,
        type: "REFERRAL_REWARD",
        points: rewardPoints,
        amount: 0,
        balanceAfter: referrerWallet.balance,
        pointsAfter: newPoints,
        description: `Referral reward for referring user #${newUserId}`,
        reference: `REFERRAL_${referralCode}`,
        referenceType: "REFERRAL",
      },
    }),
    prisma.referral.update({
      where: { id: referral.id },
      data: { referredId: newUserId, isRedeemed: true, usedCount: { increment: 1 } },
    }),
  ]);

  return rewardPoints;
}

export function calculateTier(lifetimePoints: number): VipTier {
  if (lifetimePoints >= TIER_THRESHOLDS.PLATINUM) return "PLATINUM";
  if (lifetimePoints >= TIER_THRESHOLDS.GOLD) return "GOLD";
  if (lifetimePoints >= TIER_THRESHOLDS.SILVER) return "SILVER";
  return "BRONZE";
}

export function generateReferralCode(name: string): string {
  const sanitized = name.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4);
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${sanitized}${suffix}`;
}
