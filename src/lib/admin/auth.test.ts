import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  checkLoginRateLimit,
  clearFailedLogins,
  recordFailedLogin,
  signAdminSessionToken,
  verifyAdminSessionToken,
  verifyPasscode,
} from "./auth";

describe("admin auth helpers", () => {
  it("verifies passcodes in constant time", () => {
    assert.equal(verifyPasscode("secret-123", "secret-123"), true);
    assert.equal(verifyPasscode("wrong", "secret-123"), false);
    assert.equal(verifyPasscode("", "secret-123"), false);
    assert.equal(verifyPasscode("secret-123", ""), false);
  });

  it("signs, verifies, and rejects expired or tampered tokens", () => {
    const secret = "test-hmac-secret";
    const now = 1_700_000_000_000;
    const token = signAdminSessionToken(now, secret);
    assert.ok(token);

    assert.equal(verifyAdminSessionToken(token, now + 1000, secret), true);
    assert.equal(verifyAdminSessionToken(token, now + 1000, "other-secret"), false);
    assert.equal(verifyAdminSessionToken(token + "x", now + 1000, secret), false);
    assert.equal(
      verifyAdminSessionToken(token, now + 8 * 24 * 60 * 60 * 1000, secret),
      false
    );
  });

  it("enforces login rate limiting per IP after 5 failures", () => {
    const ip = "203.0.113.10";
    const now = 1_700_000_000_000;
    clearFailedLogins(ip);

    for (let i = 0; i < 5; i++) {
      assert.equal(checkLoginRateLimit(ip, now + i * 1000).allowed, true);
      recordFailedLogin(ip, now + i * 1000);
    }

    const blocked = checkLoginRateLimit(ip, now + 10_000);
    assert.equal(blocked.allowed, false);
    assert.ok((blocked.retryAfterSec ?? 0) > 0);

    // After window passes, allowed again
    assert.equal(checkLoginRateLimit(ip, now + 16 * 60 * 1000).allowed, true);
    clearFailedLogins(ip);
  });
});
