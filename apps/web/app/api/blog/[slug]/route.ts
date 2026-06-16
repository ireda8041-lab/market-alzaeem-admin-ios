import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse, notFoundResponse } from "@/lib/api-response";
import { cacheGet, cacheSet, CACHE_KEYS } from "@/lib/cache";

const CACHE_TTL = 60;

export async function GET(request: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;

    const cached = await cacheGet(CACHE_KEYS.blogPost(slug));
    if (cached) {
      prisma.blogPost.update({ where: { slug, isPublished: true }, data: { views: { increment: 1 } } }).catch(() => {});
      return successResponse(cached);
    }

    const post = await prisma.blogPost.findUnique({ where: { slug, isPublished: true } });

    if (!post) return notFoundResponse("Blog post not found");

    const data = { post };
    await cacheSet(CACHE_KEYS.blogPost(slug), data, CACHE_TTL);

    await prisma.blogPost.update({ where: { id: post.id }, data: { views: { increment: 1 } } });

    return successResponse(data);
  } catch (error) {
    console.error("Blog post fetch error:", error);
    return errorResponse("Failed to fetch blog post");
  }
}
