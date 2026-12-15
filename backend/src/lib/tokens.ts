import jwt from "jsonwebtoken";
import { AUTH_LIMITS, type Role } from "#shared";
import { env } from "../config/env";
import { unauthorized } from "./errors";

export type AccessClaims = { sub: string; role: Role; collegeId?: string };

const ISSUER = "engimeet";

export const signAccessToken = (claims: AccessClaims) =>
  jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    expiresIn: AUTH_LIMITS.accessTokenTtlSeconds,
    audience: "access",
    issuer: ISSUER,
  });

export function verifyAccessToken(token: string): AccessClaims {
  try {
    const p = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      audience: "access",
      issuer: ISSUER,
    }) as jwt.JwtPayload;
    return {
      sub: String(p.sub),
      role: p.role as Role,
      collegeId: p.collegeId as string | undefined,
    };
  } catch {
    throw unauthorized("Invalid or expired token");
  }
}

/** Short-lived token proving a password-reset OTP was verified (closes the GyaanMate bypass, SRS 3.3). */
export const signResetToken = (userId: string, passwordVersion: number) =>
  jwt.sign({ passwordVersion }, env.JWT_ACCESS_SECRET, {
    subject: userId,
    expiresIn: AUTH_LIMITS.resetTokenTtlSeconds,
    audience: "reset",
    issuer: ISSUER,
  });

export function verifyResetToken(token: string): { userId: string; passwordVersion: number } {
  try {
    const p = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      algorithms: ["HS256"],
      audience: "reset",
      issuer: ISSUER,
      maxAge: AUTH_LIMITS.resetTokenTtlSeconds,
    }) as jwt.JwtPayload;
    const version: unknown = p.passwordVersion;
    if (!p.sub || typeof version !== "number" || !Number.isSafeInteger(version) || version < 0) {
      throw unauthorized();
    }
    return { userId: p.sub, passwordVersion: version };
  } catch {
    throw unauthorized("Reset session expired. Please request a new code.");
  }
}
