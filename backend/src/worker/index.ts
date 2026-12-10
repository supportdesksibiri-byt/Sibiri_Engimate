import { Queue, Worker, type ConnectionOptions } from "bullmq";
import { connectDb, disconnectDb } from "#db";
import { QUEUES } from "#shared";
import { env } from "./env";
import { logger } from "./logger";
import { processEmail } from "./processors/email";
import { processFile } from "./processors/files";
import { notImplemented } from "./processors/placeholder";
import { processScheduled, SCHEDULES } from "./processors/scheduled";

const connection = { url: env.REDIS_URL, maxRetriesPerRequest: null } as ConnectionOptions;

async function main() {
  await connectDb({ uri: env.MONGODB_URI, maxPoolSize: 20, appName: "engimeet-worker" });

  const handlers = {
    email: processEmail,
    notify: notImplemented("notify"),
    files: processFile,
    ai: notImplemented("ai"),
    export: notImplemented("export"),
    import: notImplemented("import"),
    scheduled: processScheduled,
  } as const;

  const workers = (Object.keys(QUEUES) as (keyof typeof QUEUES)[]).map((key) => {
    const cfg = QUEUES[key];
    const w = new Worker(cfg.name, handlers[key] as never, {
      connection,
      concurrency: cfg.concurrency,
    });
    w.on("failed", (job, err) =>
      logger.error({ queue: cfg.name, jobId: job?.id, err: err.message }, "job failed"),
    );
    w.on("completed", (job) => logger.debug({ queue: cfg.name, jobId: job.id }, "job done"));
    return w;
  });

  // Register repeatable jobs (idempotent: same scheduler id = upsert). Timezone IST per TDD.
  const scheduled = new Queue(QUEUES.scheduled.name, { connection });
  for (const s of SCHEDULES) {
    await scheduled.upsertJobScheduler(
      s.name,
      { pattern: s.pattern, tz: "Asia/Kolkata" },
      { name: s.name },
    );
  }

  logger.info({ queues: workers.length }, "worker started");

  const shutdown = async (signal: string) => {
    logger.info({ signal }, "worker shutting down");
    await Promise.allSettled(workers.map((w) => w.close())); // waits for active jobs
    await Promise.allSettled([scheduled.close(), disconnectDb()]);
    process.exit(0);
  };
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
  process.on("SIGINT", () => void shutdown("SIGINT"));
}

main().catch((err) => {
  logger.fatal({ err }, "worker failed to start");
  process.exit(1);
});
