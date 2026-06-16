import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { getProductRecommendations } from "@/lib/ai-recommendations";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();
  try {
    const limit = parseInt(new URL(request.url).searchParams.get("limit") || "6");
    const recs = await getProductRecommendations(user.id, limit);
    return successResponse({ recommendations: recs });
  } catch (error) { return errorResponse("Failed to get recommendations"); }
}
