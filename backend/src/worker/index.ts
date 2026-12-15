import { Queue, Worker, type ConnectionOptions } from "bullmq";
import { connectDb, disconnectDb } from "#db";
import { QUEUES } from "#shared";
import { env } from "./env";
import { transport } from "./lib/mailer";
import { logger } from "./logger";
import { processEmail } from "./processors/email";
import { processFile } from "./processors/files";
import { notImplemented } from "./processors/placeholder";
import { processScheduled, SCHEDULES } from "./processors/scheduled";

const connection = { url: env.REDIS_URL, maxRetriesPerRequest: null } as ConnectionOptions;

async function main() {
  await connectDb({ uri: env.MONGODB_URI, maxPoolSize: 20, appName: "engimeet-worker" });

  void transport.verify().then(
    () => logger.info("SMTP connection verified"),
    (error: unknown) => {
      const smtp = error as { code?: string; responseCode?: number } | null;
      logger.warn(
        { smtpCode: smtp?.code, smtpResponseCode: smtp?.responseCode },
        "SMTP connection check failed",
      );
    },
  );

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
    w.on("error", (error) =>
      logger.error({ queue: cfg.name, errorType: error.name }, "Queue worker error"),
    );
    w.on("failed", (job, err) =>
      logger.error({ queue: cfg.name, jobId: job?.id, err: err.message }, "job failed"),
    );
    w.on("completed", (job, result) => {
      const context = { queue: cfg.name, jobId: job.id };
      if (key === "email") {
        logger.info(context, result ? "SMTP server accepted email" : "Expired email code skipped");
      } else {
        logger.debug(context, "job done");
      }
    });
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
    transport.close();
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
