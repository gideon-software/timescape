import { NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkLoginRateLimit,
  clearFailedLogins,
  isAdminConfigured,
  isAdminRequest,
  recordFailedLogin,
  signAdminSessionToken,
  verifyPasscode,
} from "@/lib/admin/auth";

function getClientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return request.headers.get("x-real-ip") || "unknown";
}

export async function GET() {
  const configured = isAdminConfigured();
  const authenticated = configured ? await isAdminRequest() : false;
  return NextResponse.json({ authenticated, configured });
}

export async function POST(request: Request) {
  if (!isAdminConfigured()) {
    return NextResponse.json(
      { error: "ADMIN_SECRET is not configured on this server." },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);
  const limit = checkLoginRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many failed attempts. Please wait ${limit.retryAfterSec} seconds and try again.`,
      },
      { status: 429 }
    );
  }

  let passcode = "";
  try {
    const body = (await request.json()) as { passcode?: unknown };
    passcode = typeof body.passcode === "string" ? body.passcode : "";
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!verifyPasscode(passcode)) {
    recordFailedLogin(ip);
    return NextResponse.json({ error: "Incorrect passcode." }, { status: 401 });
  }

  clearFailedLogins(ip);
  const token = signAdminSessionToken();
  if (!token) {
    return NextResponse.json(
      { error: "Unable to create session token." },
      { status: 500 }
    );
  }

  const res = NextResponse.json({ ok: true, authenticated: true });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
