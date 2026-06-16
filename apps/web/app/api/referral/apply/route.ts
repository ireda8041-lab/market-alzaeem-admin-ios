import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { processReferralReward } from "@/lib/loyalty";

const applyReferralSchema = z.object({
  code: z.string().min(1, "كود الإحالة مطلوب").trim().toUpperCase(),
});

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const parsed = applyReferralSchema.safeParse(body);
    if (!parsed.success) return validationErrorResponse("بيانات غير صالحة", parsed.error.issues);

    const { code } = parsed.data;

    const referral = await prisma.referral.findUnique({ where: { code: code.toUpperCase() } });
    if (!referral) return errorResponse("Invalid referral code");
    if (referral.referrerId === user.id) return errorResponse("Cannot use your own referral code");
    if (referral.isRedeemed && !referral.maxUses) return errorResponse("Referral code already used");
    if (referral.maxUses && referral.usedCount >= referral.maxUses) return errorResponse("Referral code expired");

    const alreadyReferred = await prisma.referral.findFirst({
      where: { referredId: user.id },
    });
    if (alreadyReferred) return errorResponse("You were already referred by someone");

    const reward = await processReferralReward(code, user.id);
    if (!reward) return errorResponse("Failed to process referral");

    return successResponse({ reward }, "Referral applied! You and your referrer both get rewards");
  } catch (error) {
    return errorResponse("Failed to apply referral code");
  }
}
