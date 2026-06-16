import jwt, { SignOptions } from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { prisma } from "./prisma";

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET;
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET;

function getAccessSecret(): string {
  if (!ACCESS_SECRET) throw new Error("JWT_ACCESS_SECRET is not configured");
  return ACCESS_SECRET;
}
function getRefreshSecret(): string {
  if (!REFRESH_SECRET) throw new Error("JWT_REFRESH_SECRET is not configured");
  return REFRESH_SECRET;
}
const ACCESS_EXPIRES = 15 * 60; // 15 minutes in seconds
const ACCESS_EXPIRES_MS = ACCESS_EXPIRES * 1000;
const REFRESH_EXPIRES = 30 * 24 * 60 * 60; // 30 days in seconds
const REFRESH_EXPIRES_MS = 30 * 24 * 60 * 60 * 1000;

export const AUTH_TOKEN_COOKIE = "auth_token";

export interface JwtPayload {
  userId: number;
  role: string;
  branchId: number | null;
}

export function generateAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload as object, getAccessSecret(), { expiresIn: ACCESS_EXPIRES } satisfies SignOptions);
}

export function generateRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload as object, getRefreshSecret(), { expiresIn: REFRESH_EXPIRES } satisfies SignOptions);
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, getAccessSecret(), { algorithms: ["HS256"] }) as JwtPayload;
}

export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, getRefreshSecret(), { algorithms: ["HS256"] }) as JwtPayload;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function setRefreshTokenCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set("refreshToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: REFRESH_EXPIRES_MS / 1000,
  });
}

export async function clearRefreshTokenCookie() {
  const cookieStore = await cookies();
  cookieStore.set("refreshToken", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
}

export async function getRefreshTokenFromCookie(): Promise<string | undefined> {
  const cookieStore = await cookies();
  return cookieStore.get("refreshToken")?.value;
}

/** Short-lived access token cookie — used by middleware to protect /dashboard routes */
export async function setAccessTokenCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_TOKEN_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: ACCESS_EXPIRES,
  });
}

export async function clearAccessTokenCookie() {
  const cookieStore = await cookies();
  cookieStore.set(AUTH_TOKEN_COOKIE, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

export async function getAuthUser(request: Request) {
  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.split(" ")[1];
  try {
    const payload = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        customerType: true,
        isActive: true,
        isApprovedB2B: true,
        branchId: true,
      },
    });

    if (!user || !user.isActive) return null;
    return user;
  } catch {
    return null;
  }
}

export function generateOrderNumber(): string {
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0");
  return `ORD-${dateStr}-${random}`;
}
