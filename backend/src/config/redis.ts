import { Redis } from "ioredis";
import { env, isTest } from "./env";
import { logger } from "./logger";

/** General purpose client (cache, rate limits). BullMQ gets its own connections in queues/connection.ts. */
export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 1,
  connectTimeout: 5000,
  commandTimeout: 1500, // Redis down must not stall every request (rate limiter fails open)
  retryStrategy: (n) => Math.min(n * 200, 3000),
});
redis.on("error", (err) => {
  if (isTest) return;
  const { code } = err as NodeJS.ErrnoException;
  logger.error({ errorCode: code, reason: err.message || code || err.name }, "Redis error");
});
