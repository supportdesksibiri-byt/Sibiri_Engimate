import type { Job } from "bullmq";
import { logger } from "../logger";

/** Queues whose features are not built yet (notify, ai, export, import). Fail loudly so nothing is silently dropped. */
export const notImplemented = (queue: string) => async (job: Job) => {
  logger.error(
    { queue, jobId: job.id, name: job.name },
    "no processor implemented for this job yet",
  );
  throw new Error(`${queue} processor not implemented`);
};
