import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const adminUser = await getAuthUser(request);
  if (!adminUser || !hasPermission(adminUser.role, "finance.view")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const userId = parseInt(searchParams.get("userId") || "");
    if (!userId) return errorResponse("userId is required");

    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const wallet = await prisma.wallet.findUnique({ where: { userId } });
    if (!wallet) return successResponse({ wallet: null, transactions: [], total: 0, page, limit });

    const [transactions, total] = await Promise.all([
      prisma.walletTransaction.findMany({
        where: { walletId: wallet.id },
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.walletTransaction.count({ where: { walletId: wallet.id } }),
    ]);

    return successResponse({ wallet: { balance: wallet.balance, points: wallet.points }, transactions, total, page, limit });
  } catch (error) {
    console.error("Admin wallet fetch error:", error);
    return errorResponse("Failed to fetch wallet");
  }
}
