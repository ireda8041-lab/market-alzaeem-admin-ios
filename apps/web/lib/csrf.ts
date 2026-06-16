import { createHash, timingSafeEqual } from "node:crypto";

const CSRF_SECRET = process.env.CSRF_SECRET || process.env.JWT_ACCESS_SECRET || "csrf-fallback-secret-change-in-production";
const TOKEN_TTL_MS = 30 * 60 * 1000;

function encodeBase64(buf: Buffer): string {
  return buf.toString("base64url");
}

function decodeBase64(str: string): Buffer {
  return Buffer.from(str, "base64url");
}

export function generateCsrfToken(): string {
  const expiresAt = Date.now() + TOKEN_TTL_MS;
  const expiresStr = expiresAt.toString(36);
  const hmac = createHash("sha256").update(`${expiresStr}:${CSRF_SECRET}`).digest().subarray(0, 12);
  return `${expiresStr}.${encodeBase64(hmac)}`;
}

export function validateCsrfToken(token: string): boolean {
  try {
    const dot = token.indexOf(".");
    if (dot === -1) return false;
    const expiresStr = token.substring(0, dot);
    const hmacB64 = token.substring(dot + 1);
    const expiresAt = parseInt(expiresStr, 36);
    if (Number.isNaN(expiresAt) || Date.now() > expiresAt) return false;
    const expected = createHash("sha256").update(`${expiresStr}:${CSRF_SECRET}`).digest().subarray(0, 12);
    const actual = decodeBase64(hmacB64);
    if (expected.length !== actual.length) return false;
    return timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}

export function csrfResponse() {
  const token = generateCsrfToken();
  return { token, expiresIn: TOKEN_TTL_MS };
}