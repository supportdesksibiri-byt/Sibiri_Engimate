import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { AUTH_LIMITS } from "#shared";
import { env } from "../config/env";

export const generateOtp = () =>
  String(randomInt(0, 10 ** AUTH_LIMITS.otpLength)).padStart(AUTH_LIMITS.otpLength, "0");

/** OTPs are stored hashed, salted per email+purpose and peppered with a server secret. */
export const hashOtp = (code: string, email: string, purpose: string) =>
  createHmac("sha256", env.JWT_REFRESH_SECRET).update(`${purpose}:${email}:${code}`).digest("hex");

export const hashToken = (token: string) =>
  createHmac("sha256", env.JWT_REFRESH_SECRET).update(token).digest("hex");

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("base64url");

export const safeEqual = (a: string, b: string) => {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
};

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
