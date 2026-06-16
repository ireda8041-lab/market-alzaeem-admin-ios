import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const status = searchParams.get("status");

    const skip = (page - 1) * limit;
    const where: Record<string, unknown> = { userId: user.id };
    if (status) where.status = status;

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: where as never,
        include: {
          items: {
            select: {
              id: true,
              quantity: true,
              price: true,
              total: true,
              product: { select: { id: true, name: true, imageUrl: true } },
            },
          },
          statusHistory: { take: 1, orderBy: { createdAt: "desc" } },
          branch: { select: { id: true, name: true } },
        },
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
      }),
      prisma.order.count({ where: where as never }),
    ]);

    return successResponse({
      orders,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("My orders fetch error:", error);
    return errorResponse("Failed to fetch orders");
  }
}
