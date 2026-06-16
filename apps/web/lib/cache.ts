import Redis from "ioredis";

const DEFAULT_TTL = 300;

let redis: Redis | null = null;

export function getRedisClient() {
  if (redis) return redis;
  if (process.env.REDIS_URL) {
    try {
      redis = new Redis(process.env.REDIS_URL, {
        enableOfflineQueue: false,
        lazyConnect: true,
        retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 2000)),
      });
    } catch {
      console.warn("Redis connection failed. Cache disabled.");
    }
  }
  return redis;
}

export async function cacheGet<T>(key: string): Promise<T | null> {
  const client = getRedisClient();
  if (!client) return null;
  try {
    const value = await client.get(key);
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export async function cacheSet(key: string, value: unknown, ttl = DEFAULT_TTL): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.setex(key, ttl, JSON.stringify(value));
  } catch {
  }
}

export async function cacheDel(key: string): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    await client.del(key);
  } catch {
  }
}

export async function cacheDelPattern(pattern: string): Promise<void> {
  const client = getRedisClient();
  if (!client) return;
  try {
    const keys = await client.keys(pattern);
    if (keys.length > 0) await client.del(...keys);
  } catch {
  }
}

export const CACHE_KEYS = {
  products: (page: number, filters: string) => `products:${page}:${filters}`,
  product: (idOrSlug: string) => `product:${idOrSlug}`,
  categories: "categories",
  settings: (group: string) => `settings:${group}`,
  branches: "branches",
  deliveryZones: "delivery:zones",
  health: "health",
  reports: (dateFrom: string, dateTo: string, branchId: string) => `reports:${dateFrom}:${dateTo}:${branchId}`,
  blog: (page: number, limit: number, category: string) => `blog:${page}:${limit}:${category}`,
  blogPost: (slug: string) => `blog:post:${slug}`,
};
