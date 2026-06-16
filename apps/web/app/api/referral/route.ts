import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { generateReferralCode, processReferralReward } from "@/lib/loyalty";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  const referrals = await prisma.referral.findMany({
    where: { referrerId: user.id },
    include: { referred: { select: { id: true, name: true, createdAt: true } } },
    orderBy: { createdAt: "desc" },
  });

  return successResponse({ referrals, total: referrals.length });
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const existing = await prisma.referral.findFirst({ where: { referrerId: user.id } });
    if (existing) {
      return successResponse({ referral: existing, code: existing.code }, "Existing referral code");
    }

    const code = generateReferralCode(user.name);
    const referral = await prisma.referral.create({
      data: { code, referrerId: user.id, rewardValue: 100 },
    });

    return successResponse({ referral, code }, "Referral code created", 201);
  } catch (error) {
    return errorResponse("Failed to create referral code");
  }
}
