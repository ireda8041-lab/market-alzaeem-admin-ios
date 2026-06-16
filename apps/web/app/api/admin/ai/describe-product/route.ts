import { NextRequest } from "next/server";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";
import { generateProductDescription } from "@/lib/ai";

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "products.create")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const { name, category, price, wholesalePrice, features } = body;
    if (!name) return errorResponse("Product name is required");

    const description = await generateProductDescription({ name, category, price, wholesalePrice, features });
    return successResponse({ description });
  } catch (error) {
    console.error("AI describe error:", error);
    return errorResponse("Failed to generate description");
  }
}
