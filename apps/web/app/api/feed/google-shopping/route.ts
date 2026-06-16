import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://marketalzaeem.com";
const CURRENCY = "EGP";
const STORE_NAME = "سوق الزعيم";
const GOOGLE_CATEGORY_MAP: Record<string, string> = {
  خضروات: "4762",
  فواكه: "4774",
  لحوم: "4940",
  ألبان: "4999",
  مخبوزات: "5031",
  مشروبات: "4999",
  منظفات: "4999",
  default: "4999",
};

function escapeXml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limit = Math.min(2500, parseInt(searchParams.get("limit") || "500"));

    const products = await prisma.product.findMany({
      where: { isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
        sku: true,
        barcode: true,
        price: true,
        discountedPrice: true,
        description: true,
        imageUrl: true,
        stock: true,
        unit: true,
        weight: true,
        createdAt: true,
        category: { select: { name: true } },
        images: { take: 1, orderBy: { sortOrder: "asc" }, select: { url: true } },
      },
      take: limit,
      orderBy: { updatedAt: "desc" },
    });

    const items = products.map((p) => {
      const imageUrl = p.imageUrl || p.images?.[0]?.url || "";
      const finalPrice = p.discountedPrice ?? p.price;
      const availability = p.stock > 0 ? "in_stock" : "out_of_stock";
      const googleCategory = GOOGLE_CATEGORY_MAP[p.category?.name || ""] || GOOGLE_CATEGORY_MAP.default;
      const productUrl = `${BASE_URL}/products/${p.slug}`;

      return `  <item>
    <g:id>${escapeXml(String(p.id))}</g:id>
    <g:title>${escapeXml(p.name)}</g:title>
    <g:description>${escapeXml(p.description || p.name)}</g:description>
    <g:link>${escapeXml(productUrl)}</g:link>
    <g:image_link>${escapeXml(imageUrl)}</g:image_link>
    <g:availability>${availability}</g:availability>
    <g:price>${finalPrice.toFixed(2)} ${CURRENCY}</g:price>
    <g:sale_price>${p.discountedPrice ? `${p.discountedPrice.toFixed(2)} ${CURRENCY}` : ""}</g:sale_price>
    <g:brand>${escapeXml(STORE_NAME)}</g:brand>
    <g:condition>new</g:condition>
    <g:google_product_category>${googleCategory}</g:google_product_category>
    <g:product_type>${escapeXml(p.category?.name || "")}</g:product_type>
    <g:mpn>${escapeXml(p.sku || String(p.id))}</g:mpn>
    <g:identifier_exists>${p.barcode || p.sku ? "yes" : "no"}</g:identifier_exists>
    ${p.barcode ? `<g:gtin>${escapeXml(p.barcode)}</g:gtin>` : ""}
    <g:unit_pricing_measure>${p.weight ? `${p.weight} g` : ""}</g:unit_pricing_measure>
  </item>`;
    });

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss xmlns:g="http://base.google.com/ns/1.0" version="2.0">
  <channel>
    <title>${escapeXml(STORE_NAME)} - Google Shopping Feed</title>
    <link>${escapeXml(BASE_URL)}</link>
    <description>${escapeXml(STORE_NAME)} product feed for Google Merchant Center</description>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items.join("\n")}
  </channel>
</rss>`;

    return new Response(xml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (error) {
    console.error("Google Shopping feed error:", error);
    return new Response(`<?xml version="1.0" encoding="UTF-8"?><error>Failed to generate feed</error>`, {
      status: 500,
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    });
  }
}
