import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRedisClient } from "@/lib/cache";

export const dynamic = "force-dynamic";

async function checkWsServer(): Promise<{ status: string; error?: string }> {
  if (process.env.NODE_ENV === "test" || process.env.NODE_ENV === "development") {
    return { status: "not_checked" };
  }
  try {
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:3001";
    const httpUrl = wsUrl.replace("ws://", "http://").replace("wss://", "https://");
    const res = await fetch(`${httpUrl}/health`, { signal: AbortSignal.timeout(3000) });
    if (res.ok) return { status: "healthy" };
    return { status: "unhealthy", error: `HTTP ${res.status}` };
  } catch (err) {
    return { status: "unhealthy", error: (err as Error).message };
  }
}

async function checkDisk(): Promise<{ status: string; free?: string; total?: string; error?: string }> {
  if (process.platform === "win32") {
    return { status: "not_checked", error: "unsupported platform" };
  }
  try {
    const { execSync } = await import("child_process");
    const output = execSync("df -h / | tail -1", { timeout: 2000 }).toString().trim();
    const parts = output.split(/\s+/);
    if (parts.length >= 4) {
      return { status: "healthy", total: parts[1], free: parts[3] };
    }
    return { status: "unknown" };
  } catch {
    return { status: "unknown" };
  }
}

export async function GET() {
  const start = performance.now();
  const checks: Record<string, unknown> = {};
  let allHealthy = true;

  try {
    await prisma.$queryRaw`SELECT 1`;
    checks.database = { status: "healthy" };
  } catch (err) {
    checks.database = { status: "unhealthy", error: (err as Error).message };
    allHealthy = false;
  }

  const redisClient = getRedisClient();
  if (redisClient) {
    try {
      await redisClient.ping();
      checks.redis = { status: "healthy" };
    } catch (err) {
      checks.redis = { status: "unhealthy", error: (err as Error).message };
      allHealthy = false;
    }
  } else {
    checks.redis = { status: "not_configured" };
  }

  const wsResult = await checkWsServer();
  checks.wsServer = wsResult.status === "healthy"
    ? { status: "healthy" }
    : { status: "unhealthy", error: wsResult.error };

  checks.disk = await checkDisk();

  const memUsage = process.memoryUsage();

  const data = {
    status: allHealthy ? "healthy" : "degraded",
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
    node: process.version,
    env: process.env.NODE_ENV || "development",
    responseTime: `${Math.round(performance.now() - start)}ms`,
    memory: {
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024) + "MB",
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024) + "MB",
      rss: Math.round(memUsage.rss / 1024 / 1024) + "MB",
    },
    checks,
  };

  return NextResponse.json(
    { success: allHealthy, data },
    {
      status: allHealthy ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
