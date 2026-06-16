import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify, errors } from "jose";
import { rateLimit, rateLimitHeaders } from "@/lib/rate-limit";

const jwtSecret = process.env.JWT_ACCESS_SECRET;
if (!jwtSecret) {
  throw new Error("JWT_ACCESS_SECRET environment variable is required");
}
const ACCESS_SECRET = new TextEncoder().encode(jwtSecret);

const AUTH_TOKEN_COOKIE = "auth_token";

interface JwtPayload {
  userId: number;
  role: string;
  branchId: number | null;
}

async function verifyToken(token: string): Promise<JwtPayload | null> {
  try {
    const { payload } = await jwtVerify(token, ACCESS_SECRET);
    return payload as unknown as JwtPayload;
  } catch (err) {
    if (err instanceof errors.JWTExpired) return null;
    return null;
  }
}

function addSecurityHeaders(response: NextResponse): NextResponse {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://unpkg.com https://js.stripe.com https://apis.google.com",
    "style-src 'self' 'unsafe-inline' https://unpkg.com https://fonts.googleapis.com",
    "img-src 'self' data: blob: https: http:",
    "font-src 'self' https://fonts.gstatic.com",
    "frame-src https://js.stripe.com https://www.google.com",
    "connect-src 'self' ws: wss: https://www.google-analytics.com https://o*.sentry.io https://fcm.googleapis.com",
    "worker-src 'self' blob:",
    "manifest-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");

  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("X-XSS-Protection", "1; mode=block");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), bluetooth=()");
  response.headers.set("Cross-Origin-Embedder-Policy", "require-corp");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin");

  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    response.headers.set("Content-Security-Policy", csp);
  }

  return response;
}

const publicRoutes = [
  "/", "/products", "/categories", "/about", "/privacy", "/terms",
  "/track-order", "/login", "/register", "/forgot-password", "/reset-password",
];

const publicApiRoutes = [
  "/api/health", "/api/auth/login", "/api/auth/register", "/api/auth/refresh",
  "/api/auth/forgot-password", "/api/auth/reset-password",
  "/api/products", "/api/categories", "/api/branches", "/api/settings",
  "/api/settings/public", "/api/webhooks", "/api/blog", "/api/b2b",
  "/api/orders/track", "/api/realtime/stream",
];

function isPublicRoute(pathname: string): boolean {
  if (publicRoutes.some((r) => pathname === r || pathname.startsWith(r + "/"))) return true;
  if (publicApiRoutes.some((r) => pathname === r || pathname.startsWith(r + "/"))) return true;
  if (pathname.startsWith("/_next/") || pathname.startsWith("/uploads/")) return true;
  if (pathname.startsWith("/favicon") || pathname === "/robots.txt" || pathname === "/sitemap.xml") return true;
  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/") && !pathname.startsWith("/api/webhooks")) {
    const rl = await rateLimit(request, {
      maxRequests: pathname.startsWith("/api/admin/") ? 60 : 120,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { success: false, message: "طلبات كثيرة جداً. حاول بعد دقيقة." },
        { status: 429, headers: rateLimitHeaders(rl) }
      );
    }
  }

  if (isPublicRoute(pathname)) return addSecurityHeaders(NextResponse.next());

  let token: string | null = request.cookies.get(AUTH_TOKEN_COOKIE)?.value || null;
  if (!token) {
    const authHeader = request.headers.get("Authorization");
    if (authHeader?.startsWith("Bearer ")) token = authHeader.slice(7);
  }

  const payload = token ? await verifyToken(token) : null;

  if (pathname.startsWith("/api/")) {
    if (!payload) {
      return addSecurityHeaders(
        NextResponse.json(
          { success: false, message: "Unauthorized", errorCode: "UNAUTHORIZED" },
          { status: 401 }
        )
      );
    }
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-user-id", String(payload.userId));
    requestHeaders.set("x-user-role", payload.role);
    requestHeaders.set("x-user-branch-id", payload.branchId ? String(payload.branchId) : "");
    return addSecurityHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  if (pathname.startsWith("/dashboard")) {
    if (!payload) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", pathname);
      return addSecurityHeaders(NextResponse.redirect(loginUrl));
    }
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-user-id", String(payload.userId));
    requestHeaders.set("x-user-role", payload.role);
    requestHeaders.set("x-user-branch-id", payload.branchId ? String(payload.branchId) : "");
    return addSecurityHeaders(NextResponse.next({ request: { headers: requestHeaders } }));
  }

  return addSecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|uploads/).*)"],
};
