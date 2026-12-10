import type { CookieOptions, Response } from "express";
import { AUTH_LIMITS } from "#shared";
import { env, isProd } from "../../config/env";

export const REFRESH_COOKIE = "em_rt";

const base = (): CookieOptions => ({
  httpOnly: true,
  secure: isProd,
  sameSite: "lax",
  path: "/api/v1/auth",
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
});

export const setRefreshCookie = (res: Response, value: string) =>
  res.cookie(REFRESH_COOKIE, value, {
    ...base(),
    maxAge: AUTH_LIMITS.refreshTokenTtlSeconds * 1000,
  });
export const clearRefreshCookie = (res: Response) => res.clearCookie(REFRESH_COOKIE, base());
