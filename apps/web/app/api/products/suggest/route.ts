import { NextRequest } from "next/server";
import { successResponse, errorResponse, cachedResponse } from "@/lib/api-response";
import { searchSuggestions } from "@/lib/search";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const q = searchParams.get("q")?.trim() || "";
    const limit = Math.min(10, parseInt(searchParams.get("limit") || "5", 10));

    if (q.length < 2) {
      return successResponse({ suggestions: [] });
    }

    const suggestions = await searchSuggestions(q, limit);

    return cachedResponse({ suggestions }, "Suggestions fetched", 30);
  } catch {
    return errorResponse("Failed to fetch suggestions");
  }
}
