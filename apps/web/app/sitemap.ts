import { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: baseUrl, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/products`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${baseUrl}/products/compare`, lastModified: now, changeFrequency: "weekly", priority: 0.3 },
    { url: `${baseUrl}/blog`, lastModified: now, changeFrequency: "daily", priority: 0.7 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${baseUrl}/track-order`, lastModified: now, changeFrequency: "monthly", priority: 0.4 },
    { url: `${baseUrl}/cart`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/wishlist`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/orders`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/b2b-apply`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/offline`, lastModified: now, changeFrequency: "monthly", priority: 0.1 },
    { url: `${baseUrl}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/register`, lastModified: now, changeFrequency: "monthly", priority: 0.3 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];

  try {
    const products = await prisma.product.findMany({ where: { isActive: true }, select: { slug: true, updatedAt: true }, take: 500 });
    for (const p of products) {
      entries.push({ url: `${baseUrl}/products/${p.slug}`, lastModified: p.updatedAt, changeFrequency: "weekly", priority: 0.7 });
    }
  } catch {}

  try {
    const posts = await prisma.blogPost.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true }, take: 200 });
    for (const post of posts) {
      entries.push({ url: `${baseUrl}/blog/${post.slug}`, lastModified: post.updatedAt, changeFrequency: "weekly", priority: 0.6 });
    }
  } catch {}

  return entries;
}
