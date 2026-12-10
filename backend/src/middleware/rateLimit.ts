import type { Request } from "express";
import { rateLimit, ipKeyGenerator, type Options } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import { env, isTest } from "../config/env";
import { redis } from "../config/redis";

type Cfg = { name: string; windowMs: number; limit: number; key?: (req: Request) => string };

/**
 * Distributed limiter: counters live in Redis so limits hold across all API replicas.
 * Falls back to in-memory only in tests.
 */
export function createLimiter({ name, windowMs, limit, key }: Cfg) {
  const opts: Partial<Options> = {
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    passOnStoreError: true, // fail open if Redis blips: never lock every student out
    keyGenerator: (req) => key?.(req) ?? ipKeyGenerator(req.ip ?? ""),
    handler: (_req, res) =>
      res
        .status(429)
        .json({ error: { code: "RATE_LIMITED", message: "Too many requests. Please slow down." } }),
    skip: () => isTest && env.NODE_ENV === "test" && process.env.RATE_LIMIT_IN_TESTS !== "1",
  };
  if (!isTest) {
    opts.store = new RedisStore({
      prefix: `rl:${name}:`,
      sendCommand: (...args: string[]) => redis.call(args[0]!, ...args.slice(1)) as never,
    });
  }
  return rateLimit(opts);
}

const MIN = 60_000;
export const globalLimiter = createLimiter({ name: "global", windowMs: MIN, limit: 300 });
/** Auth: 5 per 15 min per email AND ip (TDD 9.1). */
export const authLimiter = createLimiter({
  name: "auth",
  windowMs: 15 * MIN,
  limit: 5,
  key: (req) => `${ipKeyGenerator(req.ip ?? "")}:${String(req.body?.email ?? "").toLowerCase()}`,
});
export const loginLimiter = createLimiter({
  name: "login",
  windowMs: 15 * MIN,
  limit: 10,
  key: (req) => `${ipKeyGenerator(req.ip ?? "")}:${String(req.body?.email ?? "").toLowerCase()}`,
});
export const contactLimiter = createLimiter({ name: "contact", windowMs: 60 * MIN, limit: 5 });
export const uploadLimiter = createLimiter({ name: "upload", windowMs: MIN, limit: 30 });
