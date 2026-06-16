import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/auth";
import { successResponse, errorResponse, unauthorizedResponse, validationErrorResponse } from "@/lib/api-response";
import { createAuditLog } from "@/lib/audit";
import { hasPermission } from "@/lib/rbac";

export async function GET(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "20", 10)));
    const published = searchParams.get("published");
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};
    if (published === "true") where.isPublished = true;
    if (published === "false") where.isPublished = false;

    const [posts, total] = await Promise.all([
      prisma.blogPost.findMany({ where: where as never, skip, take: limit, orderBy: { createdAt: "desc" } }),
      prisma.blogPost.count({ where: where as never }),
    ]);

    return successResponse({ posts, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (error) {
    console.error("Admin blog fetch error:", error);
    return errorResponse("Failed to fetch blog posts");
  }
}

export async function POST(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const body = await request.json();
    const { title, slug, content, excerpt, imageUrl, category, tags, isPublished, seoTitle, seoDesc } = body;

    if (!title || !slug || !content) {
      return validationErrorResponse("Title, slug, and content are required");
    }

    const post = await prisma.blogPost.create({
      data: { title, slug, content, excerpt, imageUrl, authorId: user.id, category: category || "news", tags, isPublished: isPublished || false, seoTitle, seoDesc },
    });

    await createAuditLog("BLOG_CREATED", "BlogPost", String(post.id), user.id);

    return successResponse({ post }, "Blog post created", 201);
  } catch (error: any) {
    if (error?.code === "P2002") return errorResponse("Slug already exists", "DUPLICATE_SLUG", 409);
    console.error("Blog create error:", error);
    return errorResponse("Failed to create blog post");
  }
}

export async function PATCH(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const { id, ...data } = await request.json();
    if (!id) return errorResponse("ID is required");

    const post = await prisma.blogPost.update({ where: { id }, data });
    await createAuditLog("BLOG_UPDATED", "BlogPost", String(id), user.id);

    return successResponse({ post }, "Blog post updated");
  } catch (error) {
    console.error("Blog update error:", error);
    return errorResponse("Failed to update blog post");
  }
}

export async function DELETE(request: NextRequest) {
  const user = await getAuthUser(request);
  if (!user || !hasPermission(user.role, "settings.update")) return unauthorizedResponse();

  try {
    const { id } = await request.json();
    if (!id) return errorResponse("ID is required");

    await prisma.blogPost.delete({ where: { id } });
    await createAuditLog("BLOG_DELETED", "BlogPost", String(id), user.id);

    return successResponse(null, "Blog post deleted");
  } catch (error) {
    console.error("Blog delete error:", error);
    return errorResponse("Failed to delete blog post");
  }
}
