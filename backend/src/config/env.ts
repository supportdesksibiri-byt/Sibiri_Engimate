import { z } from "zod";

const bool = (def: "true" | "false") =>
  z
    .enum(["true", "false"])
    .default(def)
    .transform((v) => v === "true");

/** Google's published test secret: every check passes. Development and tests only. */
const RECAPTCHA_TEST_SECRET = "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().default(5000),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  PUBLIC_WEB_URL: z.string().url(),
  /** extra CORS origins, comma separated */
  CORS_ORIGINS: z.string().default(""),
  COOKIE_DOMAIN: z.string().optional().default(""),
  TRUST_PROXY: z.coerce.number().int().default(1),

  MONGODB_URI: z.string().min(1),
  MONGODB_POOL_SIZE: z.coerce.number().int().default(50),
  REDIS_URL: z.string().min(1),

  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),

  S3_ENDPOINT: z.string().url(),
  S3_REGION: z.string().default("auto"),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_BUCKET_PRIVATE: z.string().default("engimeet-private"),
  S3_BUCKET_PUBLIC: z.string().default("engimeet-public"),
  S3_BUCKET_BACKUPS: z.string().default("engimeet-backups"),

  AI_SERVICE_URL: z.string().url(),
  AI_SERVICE_TOKEN: z.string().min(16),

  MEILI_URL: z.string().url().optional(),
  MEILI_KEY: z.string().optional(),

  /** development only: log OTP codes instead of relying on a mail server */
  DEV_LOG_OTP: bool("false"),

  RECAPTCHA_SECRET_KEY: z
    .string()
    .optional()
    .transform((v) => v || RECAPTCHA_TEST_SECRET),

  GOOGLE_CLIENT_ID: z.string().trim().default(""),
  GOOGLE_CLIENT_SECRET: z.string().trim().default(""),
  GOOGLE_REDIRECT_URI: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]).default(""),

  ENABLE_SWAGGER: bool("false"),
  ENABLE_METRICS: bool("true"),

  /** Optional initial platform admin credentials for a new account. */
  ADMIN_NAME: z.string().trim().min(1).max(80).default("EngiMate Admin"),
  ADMIN_EMAIL: z
    .string()
    .trim()
    .toLowerCase()
    .refine((v) => !v || z.email().safeParse(v).success, "Invalid ADMIN_EMAIL")
    .default(""),
  ADMIN_PASSWORD: z.string().default(""),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  // Refuse to start with a bad config (TDD appendix 14).
  console.error(
    "Invalid environment configuration:",
    JSON.stringify(parsed.error.flatten().fieldErrors, null, 2),
  );
  process.exit(1);
}

if (
  parsed.data.NODE_ENV === "production" &&
  parsed.data.RECAPTCHA_SECRET_KEY === RECAPTCHA_TEST_SECRET
) {
  console.error("Set RECAPTCHA_SECRET_KEY: the Google test key lets every bot through.");
  process.exit(1);
}

export const env = parsed.data;
export const isProd = env.NODE_ENV === "production";
export const isTest = env.NODE_ENV === "test";
