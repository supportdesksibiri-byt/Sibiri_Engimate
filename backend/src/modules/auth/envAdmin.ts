import bcrypt from "bcrypt";
import { User } from "#db";
import { AUTH_LIMITS } from "#shared";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { safeEqual, sha256 } from "../../lib/crypto";

type EnvAdminConfig = {
  name: string;
  email: string;
  password: string;
};

export function getEnvAdminConfig(): EnvAdminConfig | null {
  const email = env.ADMIN_EMAIL.trim().toLowerCase();
  const password = env.ADMIN_PASSWORD;
  if (!email || !password) return null;
  return { name: env.ADMIN_NAME.trim() || "EngiMate Admin", email, password };
}

/** Creates the configured admin once. Existing passwords are managed by the account. */
async function ensureEnvAdminUser(config: EnvAdminConfig) {
  const existing = await User.findOne({ email: config.email }).select("+passwordHash");
  if (existing?.role === "platformAdmin") return existing;
  if (existing) {
    logger.warn(
      { email: config.email, role: existing.role },
      "ADMIN_EMAIL belongs to a non-admin user; skipping env admin provisioning",
    );
    return null;
  }

  try {
    return await User.create({
      name: config.name,
      email: config.email,
      passwordHash: await bcrypt.hash(config.password, AUTH_LIMITS.bcryptCost),
      role: "platformAdmin",
      roleApproved: true,
      isVerified: true,
      consentAt: new Date(),
    });
  } catch (error) {
    if (!(typeof error === "object" && error !== null && "code" in error && error.code === 11000)) {
      throw error;
    }
    return User.findOne({ email: config.email, role: "platformAdmin" }).select("+passwordHash");
  }
}

/** Supports first sign-in before the configured admin has been provisioned. */
export async function bootstrapEnvAdminForLogin(email: string, password: string) {
  const config = getEnvAdminConfig();
  if (!config) return null;
  const emailMatch = safeEqual(sha256(email.trim().toLowerCase()), sha256(config.email));
  const passwordMatch = safeEqual(sha256(password), sha256(config.password));
  if (!emailMatch || !passwordMatch) return null;
  return ensureEnvAdminUser(config);
}

/** Provisions the environment admin at startup when configured. */
export async function bootstrapEnvAdminOnStartup() {
  const config = getEnvAdminConfig();
  if (!config) return;
  try {
    const admin = await ensureEnvAdminUser(config);
    if (admin) logger.info({ email: config.email }, "Environment admin account is available");
  } catch (error) {
    logger.warn(
      { error, email: config.email },
      "Could not provision platform admin from environment",
    );
  }
}
