import { prisma } from "@/lib/prisma";

export interface SearchResult {
  id: number;
  name: string;
  slug: string;
  price: number;
  wholesalePrice: number | null;
  discountedPrice: number | null;
  imageUrl: string | null;
  shortDescription: string | null;
  stock: number;
  isFeatured: boolean;
  categoryId: number;
  category: { id: number; name: string; slug: string } | null;
  rank: number;
}

const SEARCHABLE_FIELDS = ["id", "name", "slug", "price", "wholesalePrice", "discountedPrice", "imageUrl", "shortDescription", "stock", "isFeatured", "categoryId"] as const;

export async function searchProducts(
  query: string,
  options: {
    limit?: number;
    offset?: number;
    categoryId?: number;
    minPrice?: number;
    maxPrice?: number;
    inStock?: boolean;
    isFeatured?: boolean;
  } = {}
): Promise<{ results: SearchResult[]; total: number }> {
  const { limit = 20, offset = 0, categoryId, minPrice, maxPrice, inStock, isFeatured } = options;

  const conditions: string[] = [];
  const params: unknown[] = [];
  let paramIdx = 1;

  // Full-text search using tsquery with prefix matching
  const tsquery = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `${w}:*`)
    .join(" & ");

  conditions.push(`p.search_vector @@ to_tsquery('simple', $${paramIdx})`);
  params.push(tsquery);
  paramIdx++;

  conditions.push('p."isActive" = true');

  if (categoryId) {
    conditions.push(`p."categoryId" = $${paramIdx}`);
    params.push(categoryId);
    paramIdx++;
  }

  if (minPrice !== undefined) {
    conditions.push(`p.price >= $${paramIdx}`);
    params.push(minPrice);
    paramIdx++;
  }

  if (maxPrice !== undefined) {
    conditions.push(`p.price <= $${paramIdx}`);
    params.push(maxPrice);
    paramIdx++;
  }

  if (inStock) {
    conditions.push("p.stock > 0");
  }

  if (isFeatured) {
    conditions.push("p.\"isFeatured\" = true");
  }

  const whereClause = conditions.join(" AND ");

  const selectFields = SEARCHABLE_FIELDS.map((f) => `p."${f}"`).join(", ");

  const countResult = await prisma.$queryRawUnsafe<{ count: bigint }[]>(
    `SELECT COUNT(*) as count FROM "Product" p WHERE ${whereClause}`,
    ...params
  );
  const total = Number(countResult[0]?.count || 0);

  if (total === 0) return { results: [], total: 0 };

  const rows = await prisma.$queryRawUnsafe<Record<string, unknown>[]>(
    `SELECT ${selectFields}, ts_rank(p.search_vector, to_tsquery('simple', $1)) as rank,
            json_build_object('id', c.id, 'name', c.name, 'slug', c.slug) as category
     FROM "Product" p
     LEFT JOIN "Category" c ON c.id = p."categoryId"
     WHERE ${whereClause}
     ORDER BY ts_rank(p.search_vector, to_tsquery('simple', $1)) DESC, p.stock DESC, p."createdAt" DESC
     LIMIT $${paramIdx} OFFSET $${paramIdx + 1}`,
    ...params,
    limit,
    offset
  );

  const results: SearchResult[] = rows.map((row) => {
    const r: Record<string, unknown> = {};
    for (const field of SEARCHABLE_FIELDS) {
      r[field] = row[field];
    }
    r.rank = row.rank;
    try {
      r.category = typeof row.category === "string" ? JSON.parse(row.category) : row.category;
    } catch {
      r.category = null;
    }
    return r as unknown as SearchResult;
  });

  return { results, total };
}

export async function searchSuggestions(
  query: string,
  limit = 5
): Promise<{ id: number; name: string; slug: string; price: number; discountedPrice: number | null; imageUrl: string | null; stock: number; category: { name: string; slug: string } | null }[]> {
  if (query.length < 2) return [];

  const tsquery = query
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `${w}:*`)
    .join(" & ");

  const rows = await prisma.$queryRawUnsafe<
    { id: number; name: string; slug: string; price: number; discountedPrice: number | null; imageUrl: string | null; stock: number; category_name: string | null; category_slug: string | null }[]
  >(
    `SELECT p.id, p.name, p.slug, p.price, p."discountedPrice", p."imageUrl", p.stock,
            c.name as category_name, c.slug as category_slug
     FROM "Product" p
     LEFT JOIN "Category" c ON c.id = p."categoryId"
     WHERE p.search_vector @@ to_tsquery('simple', $1) AND p."isActive" = true
     ORDER BY ts_rank(p.search_vector, to_tsquery('simple', $1)) DESC, p.stock DESC
     LIMIT $2`,
    tsquery,
    limit
  );

  return rows.map((r) => ({
    id: r.id, name: r.name, slug: r.slug, price: r.price,
    discountedPrice: r.discountedPrice, imageUrl: r.imageUrl,
    stock: r.stock,
    category: r.category_name ? { name: r.category_name, slug: r.category_slug || "" } : null,
  }));
}