import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import { getCustomerSegmentation } from "@/lib/ai-recommendations";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "users.view")) return unauthorizedResponse();
  try {
    const segments = await getCustomerSegmentation();
    return successResponse(segments);
  } catch (error) { return errorResponse("Failed to segment customers"); }
}
