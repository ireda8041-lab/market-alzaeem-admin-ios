import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse } from "@/lib/api-response";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

async function checkWishlistRL(request: NextRequest) {
  const rl = await rateLimit(request, { maxRequests: 30 });
  if (!rl.allowed) {
    return NextResponse.json({ success: false, message: "Too many requests" }, { status: 429, headers: rateLimitHeaders(rl) });
  }
  return null;
}

export async function GET(request: NextRequest) {
  const rlErr = await checkWishlistRL(request);
  if (rlErr) return rlErr;
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: user.id },
      include: { product: { select: { id: true, name: true, slug: true, price: true, wholesalePrice: true, imageUrl: true, stock: true, isActive: true } } },
      orderBy: { createdAt: "desc" },
    });

    return successResponse({ wishlist: items, count: items.length });
  } catch (error) {
    console.error("Wishlist fetch error:", error);
    return errorResponse("Failed to fetch wishlist");
  }
}

export async function POST(request: NextRequest) {
  const rlErr = await checkWishlistRL(request);
  if (rlErr) return rlErr;
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { productId } = await request.json();
    if (!productId) return errorResponse("Product ID is required");

    const existing = await prisma.wishlistItem.findUnique({ where: { userId_productId: { userId: user.id, productId } } });
    if (existing) return errorResponse("Already in wishlist", "DUPLICATE", 409);

    const item = await prisma.wishlistItem.create({ data: { userId: user.id, productId } });
    return successResponse({ wishlistItem: item }, "Added to wishlist", 201);
  } catch (error) {
    console.error("Wishlist add error:", error);
    return errorResponse("Failed to add to wishlist");
  }
}

export async function DELETE(request: NextRequest) {
  const rlErr = await checkWishlistRL(request);
  if (rlErr) return rlErr;
  const user = await getAuthUser(request);
  if (!user) return unauthorizedResponse();

  try {
    const { productId } = await request.json();
    if (!productId) return errorResponse("Product ID is required");

    await prisma.wishlistItem.deleteMany({ where: { userId: user.id, productId } });
    return successResponse(null, "Removed from wishlist");
  } catch (error) {
    console.error("Wishlist remove error:", error);
    return errorResponse("Failed to remove from wishlist");
  }
}
