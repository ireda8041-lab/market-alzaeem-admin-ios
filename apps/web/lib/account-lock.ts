const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 30;

const failedAttempts = new Map<string, { count: number; lastAttempt: number; lockedUntil: number }>();

let redisClient: any = null;

try {
  if (process.env.REDIS_URL) {
    import("ioredis").then((mod: any) => {
      const Redis = mod.default;
      const client = new Redis(process.env.REDIS_URL);
      client.on("error", () => { redisClient = null; });
      redisClient = client;
    }).catch(() => {});
  }
} catch {}

export async function checkAccountLocked(phone: string): Promise<{ locked: boolean; remainingMinutes?: number }> {
  if (redisClient) {
    try {
      const data = await redisClient.get(`lock:${phone}`);
      if (data) {
        const parsed = JSON.parse(data) as { lockedUntil: number };
        if (parsed.lockedUntil > Date.now()) {
          const remaining = Math.ceil((parsed.lockedUntil - Date.now()) / 60000);
          return { locked: true, remainingMinutes: remaining };
        }
        await redisClient.del(`lock:${phone}`);
      }
    } catch {
      redisClient = null;
    }
  }

  const entry = failedAttempts.get(phone);
  if (!entry) return { locked: false };

  if (entry.lockedUntil > 0 && Date.now() < entry.lockedUntil) {
    const remaining = Math.ceil((entry.lockedUntil - Date.now()) / 60000);
    return { locked: true, remainingMinutes: remaining };
  }

  if (entry.lockedUntil > 0 && Date.now() >= entry.lockedUntil) {
    failedAttempts.delete(phone);
    return { locked: false };
  }

  return { locked: false };
}

export async function recordFailedAttempt(phone: string): Promise<{ locked: boolean; attempts: number }> {
  if (redisClient) {
    try {
      const current = await redisClient.incr(`attempts:${phone}`);
      await redisClient.expire(`attempts:${phone}`, LOCK_DURATION_MINUTES * 60);

      if (current >= MAX_FAILED_ATTEMPTS) {
        await redisClient.set(`lock:${phone}`, JSON.stringify({ lockedUntil: Date.now() + LOCK_DURATION_MINUTES * 60 * 1000 }), "PX", LOCK_DURATION_MINUTES * 60 * 1000);
        return { locked: true, attempts: current };
      }
      return { locked: false, attempts: current };
    } catch {
      redisClient = null;
    }
  }

  const entry = failedAttempts.get(phone);

  if (!entry) {
    failedAttempts.set(phone, { count: 1, lastAttempt: Date.now(), lockedUntil: 0 });
    return { locked: false, attempts: 1 };
  }

  if (entry.lockedUntil > 0 && Date.now() < entry.lockedUntil) {
    return { locked: true, attempts: entry.count };
  }

  entry.count++;
  entry.lastAttempt = Date.now();

  if (entry.count >= MAX_FAILED_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCK_DURATION_MINUTES * 60 * 1000;
    return { locked: true, attempts: entry.count };
  }

  return { locked: false, attempts: entry.count };
}

export async function resetFailedAttempts(phone: string) {
  if (redisClient) {
    try {
      await redisClient.del(`attempts:${phone}`);
      await redisClient.del(`lock:${phone}`);
    } catch {}
  }
  failedAttempts.delete(phone);
}

export async function unlockAccount(phone: string) {
  await resetFailedAttempts(phone);
}

if (typeof globalThis !== "undefined" && process.env.NODE_ENV !== "test") {
  let cleanupTimer: ReturnType<typeof setInterval> | undefined;
  if (typeof setInterval !== "undefined") {
    cleanupTimer = setInterval(() => {
      const now = Date.now();
      for (const [key, value] of failedAttempts.entries()) {
        if (value.lockedUntil > 0 && now >= value.lockedUntil) {
          failedAttempts.delete(key);
        }
      }
    }, 60 * 1000);
  }
  if (typeof process !== "undefined" && process.on) {
    process.on("beforeExit", () => { if (cleanupTimer) clearInterval(cleanupTimer); });
  }
}
