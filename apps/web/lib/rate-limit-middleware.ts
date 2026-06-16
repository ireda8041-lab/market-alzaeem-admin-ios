import { NextRequest } from "next/server";
import { rateLimit } from "./rate-limit";

const routeConfigs: Record<string, { windowMs: number; maxRequests: number }> = {
  "auth": { windowMs: 60 * 1000, maxRequests: 10 },
  "login": { windowMs: 60 * 1000, maxRequests: 5 },
  "checkout": { windowMs: 60 * 1000, maxRequests: 10 },
  "payment": { windowMs: 60 * 1000, maxRequests: 20 },
  "admin": { windowMs: 60 * 1000, maxRequests: 60 },
  "api": { windowMs: 60 * 1000, maxRequests: 120 },
  "default": { windowMs: 60 * 1000, maxRequests: 60 },
};

export function getRateLimitConfig(path: string): { windowMs: number; maxRequests: number } {
  if (path.includes("/api/auth/login")) return routeConfigs.login;
  if (path.includes("/api/auth/")) return routeConfigs.auth;
  if (path.includes("/api/orders") && !path.includes("/track") && !path.includes("/my")) return routeConfigs.checkout;
  if (path.includes("/api/payments") || path.includes("/api/webhooks")) return routeConfigs.payment;
  if (path.includes("/api/admin/")) return routeConfigs.admin;
  if (path.includes("/api/")) return routeConfigs.api;
  return routeConfigs.default;
}

export async function checkRateLimit(request: NextRequest) {
  const path = new URL(request.url).pathname;
  const config = getRateLimitConfig(path);
  const result = await rateLimit(request, config);
  return result;
}
