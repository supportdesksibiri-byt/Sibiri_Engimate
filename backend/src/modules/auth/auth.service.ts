import bcrypt from "bcrypt";
import { Types } from "mongoose";
import { Branch, OtpCode, Session, University, User } from "#db";
import {
  AUTH_LIMITS,
  APPROVAL_REQUIRED_ROLES,
  OTHER,
  type PublicUser,
  type LoginInput,
  type RegisterInput,
  type ResetPasswordInput,
  type VerifyOtpInput,
  type VerifyResetInput,
} from "#shared";
import { env } from "../../config/env";
import { logger } from "../../config/logger";
import { AppError, badRequest, conflict, unauthorized } from "../../lib/errors";
import { generateOtp, hashOtp, hashToken, randomToken, safeEqual } from "../../lib/crypto";
import { signAccessToken, signResetToken, verifyResetToken } from "../../lib/tokens";
import { enqueueEmail } from "../../queues";

type UserLike = {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: PublicUser["role"];
  isVerified: boolean;
  collegeId?: Types.ObjectId | null;
  universityId?: Types.ObjectId | null;
  branchId?: Types.ObjectId | null;
  semester?: number | null;
  language?: string | null;
  onboarding?: { done?: boolean | null } | null;
};

export const toPublicUser = (u: UserLike): PublicUser => ({
  id: String(u._id),
  name: u.name,
  email: u.email,
  role: u.role,
  isVerified: u.isVerified,
  collegeId: u.collegeId ? String(u.collegeId) : undefined,
  universityId: u.universityId ? String(u.universityId) : undefined,
  branchId: u.branchId ? String(u.branchId) : undefined,
  semester: u.semester ?? undefined,
  language: (u.language as PublicUser["language"]) ?? "en",
  onboardingDone: Boolean(u.onboarding?.done),
});

async function issueOtp(email: string, name: string, purpose: "verify" | "reset") {
  const existing = await OtpCode.findOne({ email, purpose });
  const cooldownMs = AUTH_LIMITS.otpResendCooldownSeconds * 1000;
  if (existing && Date.now() - existing.createdAt.getTime() < cooldownMs) {
    // Don't leak timing to resend spam; silently keep the current code.
    throw new AppError(
      429,
      "OTP_COOLDOWN",
      `Wait ${AUTH_LIMITS.otpResendCooldownSeconds}s before requesting another code`,
    );
  }
  const code = generateOtp();
  await OtpCode.findOneAndUpdate(
    { email, purpose },
    {
      codeHash: hashOtp(code, email, purpose),
      attempts: 0,
      expiresAt: new Date(Date.now() + AUTH_LIMITS.otpTtlSeconds * 1000),
      createdAt: new Date(),
    },
    { upsert: true, setDefaultsOnInsert: true },
  );
  // Never in production, even if the flag is set by mistake.
  if (env.DEV_LOG_OTP && env.NODE_ENV === "development")
    logger.warn({ email, purpose, code }, "DEV ONLY - verification code");
  await enqueueEmail({ type: "otp", to: email, name, code, purpose });
}

async function checkOtp(email: string, code: string, purpose: "verify" | "reset") {
  const rec = await OtpCode.findOne({ email, purpose });
  if (!rec || rec.expiresAt.getTime() < Date.now())
    throw badRequest("Code expired. Request a new one.");
  if (rec.attempts >= AUTH_LIMITS.otpMaxAttempts) {
    await rec.deleteOne();
    throw badRequest("Too many wrong attempts. Request a new code.");
  }
  if (!safeEqual(rec.codeHash, hashOtp(code, email, purpose))) {
    await OtpCode.updateOne({ _id: rec._id }, { $inc: { attempts: 1 } });
    throw badRequest("Incorrect code");
  }
  await rec.deleteOne();
}

async function createSession(userId: Types.ObjectId, meta: { ip?: string; device?: string }) {
  const secret = randomToken();
  const session = await Session.create({
    userId,
    refreshTokenHash: hashToken(secret),
    ip: meta.ip,
    device: meta.device?.slice(0, 200),
    expiresAt: new Date(Date.now() + AUTH_LIMITS.refreshTokenTtlSeconds * 1000),
  });
  return { refreshToken: `${session.id}.${secret}`, sessionId: session.id as string };
}

const accessFor = (u: UserLike) =>
  signAccessToken({
    sub: String(u._id),
    role: u.role,
    collegeId: u.collegeId ? String(u.collegeId) : undefined,
  });

const approvalPending = (user: Pick<UserLike, "role"> & { roleApproved: boolean }) =>
  APPROVAL_REQUIRED_ROLES.includes(user.role) && !user.roleApproved;

export const authService = {
  async register(input: RegisterInput) {
    const existing = await User.findOne({ email: input.email });
    if (existing && (existing.isVerified || existing.role !== "student"))
      throw conflict("An account with this email already exists");
    const passwordHash = await bcrypt.hash(input.password, AUTH_LIMITS.bcryptCost);
    // Reference data comes from `pnpm seed`. First release serves MAKAUT only (SRS 1.2).
    const [branch, university] = await Promise.all([
      input.branch !== OTHER ? Branch.findOne({ code: input.branch }) : null,
      University.findOne({ code: "MAKAUT" }),
    ]);
    if (input.branch !== OTHER && !branch) throw badRequest("That branch is not available yet");
    const semester = typeof input.semester === "number" ? input.semester : null;
    const profile = {
      name: input.name,
      passwordHash,
      consentAt: new Date(),
      role: input.role,
      roleApproved: true,
      branchId: branch?._id ?? null,
      branchOther: input.branch === OTHER ? input.branchOther : null,
      universityId: university?._id ?? null,
      semester,
      semesterOther: input.semester === OTHER ? input.semesterOther : null,
      year: semester && Math.ceil(semester / 2),
    };
    if (existing) {
      const result = await User.updateOne(
        { _id: existing._id, role: existing.role, isVerified: false },
        { $set: profile },
      );
      if (!result.matchedCount) throw conflict("An account with this email already exists");
    } else {
      await User.create({ email: input.email, ...profile });
    }
    await issueOtp(input.email, input.name, "verify");
    return { email: input.email };
  },

  async verifyEmail(input: VerifyOtpInput, meta: { ip?: string; device?: string }) {
    await checkOtp(input.email, input.code, "verify");
    const user = await User.findOneAndUpdate(
      { email: input.email },
      { isVerified: true },
      { new: true },
    );
    if (!user) throw badRequest("Account not found");
    if (approvalPending(user)) return { approvalPending: true as const };
    const { refreshToken } = await createSession(user._id, meta);
    return { user: toPublicUser(user), accessToken: accessFor(user), refreshToken };
  },

  async login(input: LoginInput, meta: { ip?: string; device?: string }) {
    const user = await User.findOne({ email: input.email }).select("+passwordHash");
    // Always run bcrypt so response time doesn't reveal whether the email exists.
    const hash =
      user?.passwordHash ?? "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5h2lq3mMOl1j0Y9r5a6W7m9o8tJ2uXe";
    const match = await bcrypt.compare(input.password, hash);
    if (!user || !match) throw unauthorized("Incorrect email or password");
    if (!user.isVerified)
      throw new AppError(403, "EMAIL_NOT_VERIFIED", "Verify your email to continue");
    if (approvalPending(user))
      throw new AppError(
        403,
        "ROLE_PENDING",
        "Your role is awaiting approval from your college admin",
      );
    user.lastLoginAt = new Date();
    await user.save();
    const { refreshToken } = await createSession(user._id, meta);
    return { user: toPublicUser(user), accessToken: accessFor(user), refreshToken };
  },

  /** Rotates the refresh token. A reused (already rotated) token revokes the session (theft signal). */
  async refresh(cookie: string | undefined, meta: { ip?: string; device?: string }) {
    if (!cookie) throw unauthorized();
    const [sessionId, secret] = cookie.split(".");
    if (!sessionId || !secret || !Types.ObjectId.isValid(sessionId)) throw unauthorized();
    const session = await Session.findById(sessionId);
    if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now())
      throw unauthorized();
    if (!safeEqual(session.refreshTokenHash, hashToken(secret))) {
      await Session.updateMany(
        { userId: session.userId, revokedAt: null },
        { revokedAt: new Date() },
      );
      throw unauthorized();
    }
    const user = await User.findById(session.userId);
    if (!user?.isVerified || approvalPending(user)) throw unauthorized();
    const newSecret = randomToken();
    session.refreshTokenHash = hashToken(newSecret);
    session.expiresAt = new Date(Date.now() + AUTH_LIMITS.refreshTokenTtlSeconds * 1000); // sliding 7 days
    session.ip = meta.ip ?? session.ip;
    await session.save();
    return {
      user: toPublicUser(user),
      accessToken: accessFor(user),
      refreshToken: `${session.id}.${newSecret}`,
    };
  },

  async logout(cookie: string | undefined) {
    const sessionId = cookie?.split(".")[0];
    if (sessionId && Types.ObjectId.isValid(sessionId)) {
      await Session.updateOne({ _id: sessionId, revokedAt: null }, { revokedAt: new Date() });
    }
  },

  /** Always resolves the same way so emails can't be enumerated. */
  async forgot(email: string) {
    const user = await User.findOne({ email, isVerified: true });
    if (!user) return;
    try {
      await issueOtp(email, user.name, "reset");
    } catch (e) {
      if (!(e instanceof AppError && e.code === "OTP_COOLDOWN")) throw e;
    }
  },

  async verifyReset(input: VerifyResetInput) {
    await checkOtp(input.email, input.code, "reset");
    const user = await User.findOne({ email: input.email });
    if (!user) throw badRequest("Account not found");
    return { resetToken: signResetToken(String(user._id)) };
  },

  async reset(input: ResetPasswordInput) {
    const userId = verifyResetToken(input.resetToken);
    const passwordHash = await bcrypt.hash(input.password, AUTH_LIMITS.bcryptCost);
    const user = await User.findByIdAndUpdate(userId, { passwordHash }, { new: true });
    if (!user) throw badRequest("Account not found");
    await Session.updateMany({ userId: user._id, revokedAt: null }, { revokedAt: new Date() }); // revoke every session
    await enqueueEmail({ type: "password-changed", to: user.email, name: user.name });
  },
};
