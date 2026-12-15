import { createServer } from "node:http";
import { connectDb, disconnectDb, User } from "#db";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { redis } from "./config/redis";
import { googleEnabled } from "./modules/auth/google";
import { bootstrapEnvAdminOnStartup } from "./modules/auth/envAdmin";
import { closeQueues } from "./queues";

async function main() {
  try {
    const connection = await connectDb({
      uri: env.MONGODB_URI,
      maxPoolSize: env.MONGODB_POOL_SIZE,
      appName: "engimeet-api",
    });
    await connection.getClient().db(connection.name).command({ ping: 1 }, { timeoutMS: 5000 });
    if (googleEnabled()) {
      await User.collection.createIndex({ googleSubject: 1 }, { unique: true, sparse: true });
    }
    await bootstrapEnvAdminOnStartup();
    logger.info({ database: connection.name }, "MongoDB connected successfully");
  } catch (error) {
    logger.fatal(
      {
        errorType: error instanceof Error ? error.name : undefined,
        errorCode: (error as { code?: string | number } | null)?.code,
      },
      "MongoDB connection failed",
    );
    process.exit(1);
  }
  try {
    await redis.connect();
    await redis.ping();
    logger.info("Redis connected successfully");
  } catch {
    redis.disconnect();
    logger.fatal("Redis connection failed. Check REDIS_URL and make sure Redis is running.");
    process.exit(1);
  }

  // Loading the app initializes the rate-limit stores, which require Redis.
  const { createApp } = await import("./app");
  const server = createServer(createApp());
  // Keep-alive must outlive the load balancer / Nginx idle timeout to avoid 502s under load.
  server.keepAliveTimeout = 65_000;
  server.headersTimeout = 66_000;
  server.requestTimeout = 30_000;

  server.listen(env.PORT, () =>
    logger.info({ port: env.PORT, env: env.NODE_ENV }, "api listening"),
  );

  // Graceful shutdown: stop accepting, drain in-flight requests, close pools (zero-downtime rolling deploys).
  let closing = false;
  const shutdown = async (signal: string) => {
    if (closing) return;
    closing = true;
    logger.info({ signal }, "shutting down");
    const force = setTimeout(() => process.exit(1), 25_000).unref();
    server.close(async () => {
      await Promise.allSettled([closeQueues(), disconnectDb(), redis.quit()]);
      clearTimeout(force);
      process.exit(0);
    });
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("unhandledRejection", (err) => logger.error({ err }, "unhandledRejection"));
  process.on("uncaughtException", (err) => {
    logger.fatal({ err }, "uncaughtException");
    void shutdown("uncaughtException");
  });
}

main().catch((err) => {
  logger.fatal({ err }, "failed to start");
  process.exit(1);
});
