import { AUTH_LIMITS } from "#shared";
import { describe, expect, it, vi } from "vitest";
import { generateOtp, hashOtp, safeEqual } from "../src/lib/crypto";
import {
  signAccessToken,
  signResetToken,
  verifyAccessToken,
  verifyResetToken,
} from "../src/lib/tokens";

describe("tokens", () => {
  it("round-trips access tokens", () => {
    const t = signAccessToken({ sub: "u1", role: "student", collegeId: "c1" });
    expect(verifyAccessToken(t)).toEqual({ sub: "u1", role: "student", collegeId: "c1" });
  });
  it("a reset token is NOT a valid access token and vice versa", () => {
    expect(() => verifyAccessToken(signResetToken("u1", 0))).toThrow();
    expect(() => verifyResetToken(signAccessToken({ sub: "u1", role: "student" }))).toThrow();
  });
  it("reset token carries the user id and password version", () => {
    expect(verifyResetToken(signResetToken("u42", 2))).toEqual({
      userId: "u42",
      passwordVersion: 2,
    });
  });

  it("rejects a reset token after its lifetime", () => {
    vi.useFakeTimers();
    try {
      const token = signResetToken("u42", 0);
      vi.advanceTimersByTime(AUTH_LIMITS.resetTokenTtlSeconds * 1000);
      expect(() => verifyResetToken(token)).toThrow("Reset session expired");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("otp", () => {
  it("generates 6 digits", () => expect(generateOtp()).toMatch(/^\d{6}$/));
  it("hash is bound to email and purpose", () => {
    const h = hashOtp("123456", "a@x.com", "verify");
    expect(h).not.toBe(hashOtp("123456", "b@x.com", "verify"));
    expect(h).not.toBe(hashOtp("123456", "a@x.com", "reset"));
    expect(safeEqual(h, hashOtp("123456", "a@x.com", "verify"))).toBe(true);
  });
});
