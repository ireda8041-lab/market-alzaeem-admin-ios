import Redis from "ioredis";

const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

interface RateLimitConfig {
  windowMs?: number;
  maxRequests?: number;
}

let redis: Redis | null = null;

function getRedis() {
  if (redis) return redis;
  if (process.env.REDIS_URL) {
    try {
      redis = new Redis(process.env.REDIS_URL, {
        enableOfflineQueue: false,
        lazyConnect: true,
        retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 2000)),
      });
    } catch {
      console.warn("Rate limit Redis connection failed. Using in-memory fallback.");
    }
  }
  return redis;
}

export async function rateLimit(request: Request, config: RateLimitConfig = {}) {
  const windowMs = config.windowMs || 60 * 1000;
  const maxRequests = config.maxRequests || 30;

  const ip = request.headers.get("x-forwarded-for") ||
    request.headers.get("x-real-ip") ||
    "unknown";
  const path = new URL(request.url).pathname;
  const key = `ratelimit:${ip}:${path}`;

  const client = getRedis();
  if (client) {
    try {
      const current = await client.incr(key);
      if (current === 1) {
        await client.pexpire(key, windowMs);
      }
      return {
        allowed: current <= maxRequests,
        remaining: Math.max(0, maxRequests - current),
        limit: maxRequests,
        resetTime: Date.now() + windowMs,
      };
    } catch {
      redis = null;
    }
  }

  const now = Date.now();
  const entry = rateLimitMap.get(key);

  if (!entry || now > entry.resetTime) {
    rateLimitMap.set(key, { count: 1, resetTime: now + windowMs });
    return { allowed: true, remaining: maxRequests - 1, limit: maxRequests, resetTime: now + windowMs };
  }

  if (entry.count >= maxRequests) {
    return { allowed: false, remaining: 0, limit: maxRequests, resetTime: entry.resetTime };
  }

  entry.count++;
  return { allowed: true, remaining: maxRequests - entry.count, limit: maxRequests, resetTime: entry.resetTime };
}

export function rateLimitHeaders(result: { limit: number; remaining: number; resetTime: number }): Record<string, string> {
  return {
    "X-RateLimit-Limit": String(result.limit),
    "X-RateLimit-Remaining": String(result.remaining),
    "X-RateLimit-Reset": String(Math.ceil(result.resetTime / 1000)),
  };
}

setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, 60 * 1000);
