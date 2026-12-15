/** BullMQ queue names + concurrency (TDD 10.1). Shared by api (producer) and worker (consumer). */
export const QUEUES = {
  email: { name: "email", concurrency: 10, attempts: 5 },
  notify: { name: "notify", concurrency: 20, attempts: 3 },
  files: { name: "files", concurrency: 4, attempts: 3 },
  ai: { name: "ai", concurrency: 2, attempts: 2 },
  export: { name: "export", concurrency: 3, attempts: 2 },
  import: { name: "import", concurrency: 1, attempts: 1 },
  scheduled: { name: "scheduled", concurrency: 1, attempts: 1 },
} as const;
export type QueueKey = keyof typeof QUEUES;

export type EmailJob =
  | {
      type: "otp";
      to: string;
      name: string;
      code: string;
      purpose: "verify" | "reset";
      admin?: boolean;
    }
  | { type: "password-changed"; to: string; name: string };

export type FileJob = { fileId: string };
