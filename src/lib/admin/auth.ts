import crypto from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE_NAME = "timescape_admin_session";
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// In-memory brute-force limiter: max 5 failed attempts per 15-minute window per IP
const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failedAttempts = new Map<string, number[]>();

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_SECRET && process.env.ADMIN_SECRET.length >= 4);
}

function getSigningSecret(): string | null {
  return process.env.SESSION_SECRET || process.env.ADMIN_SECRET || null;
}

export function verifyPasscode(
  input: string,
  expected = process.env.ADMIN_SECRET
): boolean {
  if (!expected || !input) return false;
  const a = crypto.createHash("sha256").update(input).digest();
  const b = crypto.createHash("sha256").update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

export function signAdminSessionToken(
  now = Date.now(),
  secret = getSigningSecret()
): string | null {
  if (!secret) return null;
  const payload = Buffer.from(
    JSON.stringify({ role: "admin", exp: now + SESSION_TTL_MS }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(
  token: string | undefined,
  now = Date.now(),
  secret = getSigningSecret()
): boolean {
  if (!token || !secret) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as { role?: string; exp?: number };
    return (
      parsed.role === "admin" &&
      typeof parsed.exp === "number" &&
      parsed.exp > now
    );
  } catch {
    return false;
  }
}

export async function isAdminRequest(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function checkLoginRateLimit(
  ip: string,
  now = Date.now()
): { allowed: boolean; retryAfterSec?: number } {
  const key = ip || "unknown";
  const recent = (failedAttempts.get(key) ?? []).filter(
    (ts) => now - ts < WINDOW_MS
  );
  failedAttempts.set(key, recent);

  if (recent.length >= MAX_FAILED_ATTEMPTS) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    return { allowed: false, retryAfterSec };
  }
  return { allowed: true };
}

export function recordFailedLogin(ip: string, now = Date.now()): void {
  const key = ip || "unknown";
  const recent = (failedAttempts.get(key) ?? []).filter(
    (ts) => now - ts < WINDOW_MS
  );
  recent.push(now);
  failedAttempts.set(key, recent);
}

export function clearFailedLogins(ip: string): void {
  failedAttempts.delete(ip || "unknown");
}
