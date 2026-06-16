import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import { forecastLowStock } from "@/lib/ai-recommendations";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "inventory.view")) return unauthorizedResponse();
  try {
    const forecasts = await forecastLowStock();
    return successResponse({ forecasts });
  } catch (error) { return errorResponse("Failed to forecast"); }
}
