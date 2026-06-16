import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const page = Math.max(1, parseInt(new URL(request.url).searchParams.get("page") || "1"));
    const limit = 10;
    const skip = (page - 1) * limit;

    const [reviews, total, avg] = await Promise.all([
      prisma.productReview.findMany({
        where: { productId: parseInt(id), isApproved: true },
        include: { user: { select: { id: true, name: true } } },
        skip, take: limit, orderBy: { createdAt: "desc" },
      }),
      prisma.productReview.count({ where: { productId: parseInt(id), isApproved: true } }),
      prisma.productReview.aggregate({ where: { productId: parseInt(id), isApproved: true }, _avg: { rating: true } }),
    ]);

    return successResponse({
      reviews, averageRating: Math.round((avg._avg.rating || 0) * 10) / 10, totalReviews: total,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    });
  } catch (error) {
    console.error("Reviews fetch error:", error);
    return errorResponse("Failed to fetch reviews");
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { id } = await params;
    const productId = parseInt(id);
    const { rating, comment } = await request.json();

    if (!rating || rating < 1 || rating > 5) return errorResponse("Rating must be 1-5", "INVALID_RATING", 400);

    const existing = await prisma.productReview.findUnique({ where: { userId_productId: { userId: user.id, productId } } });
    if (existing) return errorResponse("You already reviewed this product", "DUPLICATE_REVIEW", 409);

    const review = await prisma.productReview.create({
      data: { rating, comment, userId: user.id, productId, isApproved: false },
      include: { user: { select: { id: true, name: true } } },
    });

    return successResponse({ review }, "Review submitted for approval", 201);
  } catch (error) {
    console.error("Review create error:", error);
    return errorResponse("Failed to submit review");
  }
}
