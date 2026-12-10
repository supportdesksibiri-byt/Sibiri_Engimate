import { Queue, type JobsOptions } from "bullmq";
import { QUEUES, type EmailJob, type FileJob, type QueueKey } from "#shared";
import { bullConnection } from "./connection";

const cache = new Map<QueueKey, Queue>();

function getQueue(key: QueueKey): Queue {
  let q = cache.get(key);
  if (!q) {
    const cfg = QUEUES[key];
    q = new Queue(cfg.name, {
      connection: bullConnection,
      defaultJobOptions: {
        attempts: cfg.attempts,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: { age: 3600, count: 1000 },
        removeOnFail: { age: 7 * 24 * 3600 },
      },
    });
    cache.set(key, q);
  }
  return q;
}

// Producers. Processors live in apps/worker.
export const enqueueEmail = (job: EmailJob, opts?: JobsOptions) =>
  getQueue("email").add(job.type, job, opts);
export const enqueueFileScan = (job: FileJob) =>
  getQueue("files").add("scan-and-process", job, { jobId: job.fileId });

export async function closeQueues() {
  await Promise.all([...cache.values()].map((q) => q.close()));
  cache.clear();
}
