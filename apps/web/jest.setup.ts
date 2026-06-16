import "dotenv/config";
import { vi } from "vitest";

// process.env.NODE_ENV = "test"; // Read-only in build
process.env.JWT_ACCESS_SECRET = "test_access_secret_do_not_use_in_production";
process.env.JWT_REFRESH_SECRET = "test_refresh_secret_do_not_use_in_production";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/market_alzaeem_test";
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    user: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      count: vi.fn(),
    },
    product: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn(),
    },
    order: {
      findUnique: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
      count: vi.fn(),
      aggregate: vi.fn(),
      groupBy: vi.fn(),
    },
    orderItem: {
      findMany: vi.fn(),
      create: vi.fn(),
      createMany: vi.fn(),
    },
    orderStatusHistory: {
      create: vi.fn(),
    },
    category: {
      findMany: vi.fn(),
      count: vi.fn(),
    },
    branch: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
    },
    cart: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
    $queryRaw: vi.fn().mockResolvedValue([{ 1: 1 }]),
    $queryRawUnsafe: vi.fn(),
    $transaction: vi.fn((fn: any) => fn()),
  },
}));

vi.mock("@/lib/account-lock", () => ({
  checkAccountLocked: vi.fn().mockResolvedValue({ locked: false }),
  recordFailedAttempt: vi.fn().mockResolvedValue({ locked: false, attempts: 1 }),
  resetFailedAttempts: vi.fn().mockResolvedValue(undefined),
  unlockAccount: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/notifications", () => ({
  sendOrderStatusNotification: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/loyalty", () => ({
  awardOrderPoints: vi.fn().mockResolvedValue(undefined),
}));
