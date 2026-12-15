import type { Job } from "bullmq";
import { User } from "#db";
import { sendTaskReminders } from "../../modules/tasks/reminders";
import { logger } from "../logger";

/** Cron table from TDD 10.1 (IST). `cleanup` and assignment reminders are real; the rest only log. */
export const SCHEDULES = [
  { name: "weekly-coach", pattern: "0 6 * * 1" }, // F-46
  { name: "reminders", pattern: "*/15 * * * *" }, // F-29/F-42/F-43
  { name: "streak-check", pattern: "5 0 * * *" }, // F-45
  { name: "feeds-sync", pattern: "0 */6 * * *" }, // F-72..F-74
  { name: "cleanup", pattern: "0 2 * * *" },
  { name: "search-reindex", pattern: "0 4 * * *" },
] as const;

export async function processScheduled(job: Job) {
  switch (job.name) {
    case "cleanup": {
      // Unverified accounts older than 24h (fixes GyaanMate's isVerifed typo - SRS 3.3). Sessions/OTPs expire via TTL indexes.
      const cutoff = new Date(Date.now() - 24 * 3600 * 1000);
      const res = await User.deleteMany({ isVerified: false, createdAt: { $lt: cutoff } });
      logger.info({ deleted: res.deletedCount }, "cleanup: removed stale unverified users");
      return;
    }
    case "reminders": {
      const sent = await sendTaskReminders();
      logger.info({ sent }, "assignment reminders sent");
      return;
    }
    default:
      logger.info({ job: job.name }, "scheduled job fired (not implemented yet)");
  }
}
