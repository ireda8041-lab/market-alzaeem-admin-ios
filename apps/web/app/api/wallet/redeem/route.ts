import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { redeemPoints } from "@/lib/loyalty";
import { z } from "zod";

const redeemSchema = z.object({ points: z.number().int().min(100) });

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const body = await request.json();
    const validation = redeemSchema.safeParse(body);
    if (!validation.success) {
      return errorResponse("Redeem at least 100 points", "VALIDATION_ERROR");
    }

    const discount = await redeemPoints(user.id, validation.data.points);
    return successResponse({ discount, pointsUsed: validation.data.points }, "Points redeemed");
  } catch (error: any) {
    return errorResponse(error.message || "Failed to redeem points");
  }
}
