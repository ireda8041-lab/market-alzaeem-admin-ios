import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/dashboard/", "/api/", "/api-docs/"] },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
