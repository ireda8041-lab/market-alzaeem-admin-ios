// @vitest-environment node
import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $queryRaw: vi.fn().mockResolvedValue([{ 1: 1 }]),
    $queryRawUnsafe: vi.fn(),
    user: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
    product: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
    order: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn() },
    category: { findMany: vi.fn(), count: vi.fn() },
  },
}));

import { GET } from "@/app/api/health/route";

describe("Health API", () => {
  it("GET /api/health returns healthy status", async () => {
    const res = await GET();
    const body = await res.json();

    expect(body.success).toBe(true);
    expect(body.data.status).toBe("healthy");
  });

  it("includes all health check fields", async () => {
    const res = await GET();
    const body = await res.json();

    expect(body.success).toBe(true);
    expect(body.data).toHaveProperty("timestamp");
    expect(body.data).toHaveProperty("uptime");
    expect(body.data).toHaveProperty("node");
    expect(body.data).toHaveProperty("env");
    expect(body.data).toHaveProperty("responseTime");
    expect(body.data).toHaveProperty("memory");
    expect(body.data).toHaveProperty("checks");
    expect(body.data.checks).toHaveProperty("database");
    expect(body.data.checks).toHaveProperty("redis");
    expect(body.data.checks.database.status).toBe("healthy");
  });

  it("returns node version string", async () => {
    const res = await GET();
    const body = await res.json();

    expect(typeof body.data.node).toBe("string");
    expect(body.data.node.length).toBeGreaterThan(0);
  });

  it("returns environment string", async () => {
    const res = await GET();
    const body = await res.json();

    expect(typeof body.data.env).toBe("string");
    expect(["development", "test", "production"]).toContain(body.data.env);
  });

  it("returns memory info with MB suffix", async () => {
    const res = await GET();
    const body = await res.json();

    expect(body.data.memory.heapUsed).toMatch(/^\d+MB$/);
    expect(body.data.memory.heapTotal).toMatch(/^\d+MB$/);
    expect(body.data.memory.rss).toMatch(/^\d+MB$/);
  });

  it("returns responseTime in ms", async () => {
    const res = await GET();
    const body = await res.json();

    expect(body.data.responseTime).toMatch(/^\d+ms$/);
  });
});
