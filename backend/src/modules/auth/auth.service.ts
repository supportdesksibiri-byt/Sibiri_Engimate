import bcrypt from "bcrypt";
import { Types } from "mongoose";
import { Branch, OtpCode, Session, University, User } from "#db";
import {
  AUTH_LIMITS,
  APPROVAL_REQUIRED_ROLES,
  OTHER,
  type PublicUser,
  type ChangePasswordInput,
  type GoogleRegisterInput,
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
import { bootstrapEnvAdminForLogin } from "./envAdmin";

type UserLike = {
  _id: Types.ObjectId;
  name: string;
  email: string;
  role: PublicUser["role"];
  isVerified: boolean;
  collegeId?: Types.ObjectId | null;
  universityId?: Types.ObjectId | null;
  branchId?: Types.ObjectId | null;
  branchOther?: string | null;
  semester?: number | null;
  semesterOther?: string | null;
  language?: string | null;
  onboarding?: { done?: boolean | null } | null;
  profile?: {
    phone?: string | null;
    about?: string | null;
    skills?: string[] | null;
    links?: {
      github?: string | null;
      linkedin?: string | null;
      portfolio?: string | null;
    } | null;
  } | null;
  passwordVersion?: number | null;
  blockedAt?: Date | null;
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
  branchOther: u.branchOther ?? undefined,
  semester: u.semester ?? undefined,
  semesterOther: u.semesterOther ?? undefined,
  language: (u.language as PublicUser["language"]) ?? "en",
  onboardingDone: Boolean(u.onboarding?.done),
  ...(u.profile && {
    profile: {
      phone: u.profile.phone ?? undefined,
      about: u.profile.about ?? undefined,
      skills: u.profile.skills?.length ? u.profile.skills : undefined,
      links: u.profile.links
        ? {
            github: u.profile.links.github ?? undefined,
            linkedin: u.profile.links.linkedin ?? undefined,
            portfolio: u.profile.links.portfolio ?? undefined,
          }
        : undefined,
    },
  }),
});

const duplicateKey = (error: unknown) =>
  typeof error === "object" && error !== null && "code" in error && error.code === 11000;

const atPasswordVersion = (version: number) =>
  version === 0
    ? { $or: [{ passwordVersion: 0 }, { passwordVersion: { $exists: false } }] }
    : { passwordVersion: version };

async function issueOtp(
  email: string,
  name: string,
  purpose: "verify" | "reset",
  resetAccount?: { passwordVersion: number; admin: boolean },
) {
  const code = generateOtp();
  const codeHash = hashOtp(code, email, purpose);
  const now = Date.now();
  const cutoff = new Date(now - AUTH_LIMITS.otpResendCooldownSeconds * 1000);
  try {
    await OtpCode.findOneAndUpdate(
      {
        email,
        purpose,
        $or: [
          { sentAt: { $lte: cutoff } },
          { sentAt: { $exists: false }, createdAt: { $lte: cutoff } },
        ],
      },
      {
        $set: {
          codeHash,
          attempts: 0,
          sentAt: new Date(now),
          expiresAt: new Date(now + AUTH_LIMITS.otpTtlSeconds * 1000),
          ...(resetAccount && { passwordVersion: resetAccount.passwordVersion }),
        },
      },
      { upsert: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (!duplicateKey(error)) throw error;
    throw new AppError(
      429,
      "OTP_COOLDOWN",
      `Wait ${AUTH_LIMITS.otpResendCooldownSeconds}s before requesting another code`,
    );
  }
  // Never in production, even if the flag is set by mistake.
  if (env.DEV_LOG_OTP && env.NODE_ENV === "development")
    logger.warn({ email, purpose, code }, "DEV ONLY - verification code");
  try {
    await enqueueEmail({
      type: "otp",
      to: email,
      name,
      code,
      purpose,
      ...(resetAccount?.admin && { admin: true }),
    });
  } catch (error) {
    await OtpCode.deleteOne({ email, purpose, codeHash });
    throw error;
  }
}

async function checkOtp(email: string, code: string, purpose: "verify" | "reset") {
  const rec = await OtpCode.findOne({ email, purpose });
  if (!rec || rec.expiresAt.getTime() < Date.now())
    throw badRequest("Code expired. Request a new one.");
  if (rec.attempts >= AUTH_LIMITS.otpMaxAttempts) {
    throw badRequest("Too many wrong attempts. Request a new code.");
  }
  const current = {
    _id: rec._id,
    codeHash: rec.codeHash,
    attempts: { $lt: AUTH_LIMITS.otpMaxAttempts },
    expiresAt: { $gt: new Date() },
  };
  if (!safeEqual(rec.codeHash, hashOtp(code, email, purpose))) {
    await OtpCode.updateOne(current, { $inc: { attempts: 1 } });
    throw badRequest("Incorrect code");
  }
  const consumed = await OtpCode.deleteOne(current);
  if (!consumed.deletedCount) throw badRequest("Code expired. Request a new one.");
  return rec.passwordVersion ?? 0;
}

type RequestMeta = { ip?: string; device?: string };

async function createSession(user: UserLike, meta: RequestMeta) {
  const secret = randomToken();
  const session = await Session.create({
    userId: user._id,
    passwordVersion: user.passwordVersion ?? 0,
    refreshTokenHash: hashToken(secret),
    ip: meta.ip,
    device: meta.device?.slice(0, 200),
    expiresAt: new Date(Date.now() + AUTH_LIMITS.refreshTokenTtlSeconds * 1000),
  });
  return `${session.id}.${secret}`;
}

const accessFor = (u: UserLike) =>
  signAccessToken({
    sub: String(u._id),
    role: u.role,
    collegeId: u.collegeId ? String(u.collegeId) : undefined,
  });

const approvalPending = (user: Pick<UserLike, "role"> & { roleApproved: boolean }) =>
  APPROVAL_REQUIRED_ROLES.includes(user.role) && !user.roleApproved;

const blocked = () =>
  new AppError(403, "ACCOUNT_BLOCKED", "This account is blocked. Contact support.");

async function startSession(user: UserLike, meta: RequestMeta) {
  if (user.blockedAt) throw blocked();
  const refreshToken = await createSession(user, meta);
  return { user: toPublicUser(user), accessToken: accessFor(user), refreshToken };
}

/** Tells the owner by email. A mail problem must not undo the change. */
const notifyPasswordChanged = (user: { email: string; name: string }) =>
  enqueueEmail({ type: "password-changed", to: user.email, name: user.name }).catch(() => {
    logger.error(
      { code: "PASSWORD_NOTICE_QUEUE_FAILED" },
      "Could not queue password change notice",
    );
  });

async function studentProfile(input: GoogleRegisterInput) {
  // Reference data comes from `pnpm seed`. First release serves MAKAUT only (SRS 1.2).
  const [branch, university] = await Promise.all([
    input.branch !== OTHER ? Branch.findOne({ code: input.branch }) : null,
    University.findOne({ code: "MAKAUT" }),
  ]);
  if (input.branch !== OTHER && !branch) throw badRequest("That branch is not available yet");
  const semester = typeof input.semester === "number" ? input.semester : null;
  return {
    name: input.name,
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
}

type GoogleIdentity = { sub: string; email: string; name: string; authoritative: boolean };

export const authService = {
  async register(input: RegisterInput) {
    const existing = await User.findOne({ email: input.email });
    if (existing && (existing.isVerified || existing.role !== "student"))
      throw conflict("An account with this email already exists");
    const passwordHash = await bcrypt.hash(input.password, AUTH_LIMITS.bcryptCost);
    const profile = { ...(await studentProfile(input)), passwordHash };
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
    return startSession(user, meta);
  },

  async login(input: LoginInput, meta: { ip?: string; device?: string }) {
    const user =
      (await User.findOne({ email: input.email }).select("+passwordHash")) ??
      (await bootstrapEnvAdminForLogin(input.email, input.password));
    // Always run bcrypt so response time doesn't reveal whether the email exists.
    const hash =
      user?.passwordHash ?? "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5h2lq3mMOl1j0Y9r5a6W7m9o8tJ2uXe";
    const match = await bcrypt.compare(input.password, hash);
    if (!user?.passwordHash || !match) throw unauthorized("Incorrect email or password");
    if (!user.isVerified)
      throw new AppError(403, "EMAIL_NOT_VERIFIED", "Verify your email to continue");
    if (user.blockedAt) throw blocked();
    if (approvalPending(user))
      throw new AppError(
        403,
        "ROLE_PENDING",
        "Your role is awaiting approval from your college admin",
      );
    user.lastLoginAt = new Date();
    await user.save();
    return startSession(user, meta);
  },

  async googleLogin(identity: GoogleIdentity, meta: RequestMeta) {
    const linked = await User.findOne({ googleSubject: identity.sub });
    if (linked) {
      if (linked.role !== "student" || !linked.isVerified) throw unauthorized();
      linked.lastLoginAt = new Date();
      await linked.save();
      return startSession(linked, meta);
    }
    if (!identity.authoritative) {
      throw new AppError(
        403,
        "GOOGLE_EMAIL_UNSUPPORTED",
        "Use a Gmail or Google Workspace address.",
      );
    }
    const existing = await User.findOne({ email: identity.email });
    if (!existing) return null;
    if (existing.role !== "student" || !existing.isVerified || existing.googleSubject) {
      throw conflict("An account already uses this email. Use your existing sign-in method.");
    }
    const user = await User.findOneAndUpdate(
      {
        _id: existing._id,
        role: "student",
        email: identity.email,
        isVerified: true,
        googleSubject: { $exists: false },
        deletedAt: null,
      },
      { $set: { googleSubject: identity.sub, lastLoginAt: new Date() } },
      { new: true },
    ).catch((error: unknown) => {
      if (duplicateKey(error)) return null;
      throw error;
    });
    if (user) return startSession(user, meta);
    const concurrent = await User.findOne({
      googleSubject: identity.sub,
      role: "student",
      isVerified: true,
    });
    if (concurrent) return startSession(concurrent, meta);
    throw conflict("An account already uses this email. Use your existing sign-in method.");
  },

  async googleRegister(
    identity: Pick<GoogleIdentity, "sub" | "email" | "name">,
    input: GoogleRegisterInput | null,
    meta: RequestMeta,
  ) {
    const profile = input
      ? await studentProfile(input)
      : {
          name:
            identity.name || identity.email.slice(0, identity.email.lastIndexOf("@")).slice(0, 80),
          consentAt: new Date(),
          role: "student" as const,
          roleApproved: true,
        };
    try {
      const user = await User.create({
        ...profile,
        googleSubject: identity.sub,
        email: identity.email,
        isVerified: true,
        lastLoginAt: new Date(),
      });
      return startSession(user, meta);
    } catch (error) {
      if (!duplicateKey(error)) throw error;
      const same = await User.findOne({
        googleSubject: identity.sub,
        role: "student",
        isVerified: true,
      });
      if (same) return startSession(same, meta);
      throw conflict("An account already uses this email. Use your existing sign-in method.");
    }
  },

  /** Rotates the refresh token. A reused (already rotated) token revokes the session (theft signal). */
  async refresh(cookie: string | undefined, meta: { ip?: string; device?: string }) {
    if (!cookie) throw unauthorized();
    const [sessionId, secret] = cookie.split(".");
    if (!sessionId || !secret || !Types.ObjectId.isValid(sessionId)) throw unauthorized();
    const session = await Session.findById(sessionId);
    if (!session || session.revokedAt || session.expiresAt.getTime() < Date.now())
      throw unauthorized();
    const user = await User.findById(session.userId);
    const passwordVersion = session.passwordVersion ?? 0;
    if (
      !user?.isVerified ||
      user.blockedAt ||
      approvalPending(user) ||
      passwordVersion !== (user.passwordVersion ?? 0)
    )
      throw unauthorized();
    if (!safeEqual(session.refreshTokenHash, hashToken(secret))) {
      await Session.updateMany(
        { userId: session.userId, revokedAt: null, ...atPasswordVersion(passwordVersion) },
        { revokedAt: new Date() },
      );
      throw unauthorized();
    }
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
      await issueOtp(user.email, user.name, "reset", {
        passwordVersion: user.passwordVersion ?? 0,
        admin: user.role === "platformAdmin" || user.role === "collegeAdmin",
      });
    } catch (e) {
      if (!(e instanceof AppError && e.code === "OTP_COOLDOWN")) {
        logger.error({ code: "RESET_EMAIL_QUEUE_FAILED" }, "Could not queue password reset email");
      }
    }
  },

  async verifyReset(input: VerifyResetInput) {
    const passwordVersion = await checkOtp(input.email, input.code, "reset");
    const user = await User.findOne({ email: input.email, isVerified: true });
    if (!user || (user.passwordVersion ?? 0) !== passwordVersion) {
      throw badRequest("Code expired. Request a new one.");
    }
    return { resetToken: signResetToken(String(user._id), passwordVersion) };
  },

  async reset(input: ResetPasswordInput) {
    const { userId, passwordVersion } = verifyResetToken(input.resetToken);
    if (!Types.ObjectId.isValid(userId)) throw unauthorized("Request a new reset code.");
    const passwordHash = await bcrypt.hash(input.password, AUTH_LIMITS.bcryptCost);
    const user = await User.findOneAndUpdate(
      {
        _id: userId,
        deletedAt: null,
        isVerified: true,
        ...atPasswordVersion(passwordVersion),
      },
      { $set: { passwordHash }, $inc: { passwordVersion: 1 } },
      { new: true },
    );
    if (!user) throw unauthorized("Reset expired or already used. Request a new code.");
    await notifyPasswordChanged(user);
  },

  /** Raising the password version signs out every other device; this one gets a new session. */
  async changePassword(userId: string, input: ChangePasswordInput, meta: RequestMeta) {
    const user = await User.findById(userId).select("+passwordHash");
    if (!user) throw unauthorized();
    if (!user.passwordHash)
      throw badRequest(
        "You sign in with Google, so you have no password yet. Log out and use “Forgot password?” to make one.",
      );
    if (!(await bcrypt.compare(input.currentPassword, user.passwordHash)))
      throw badRequest("Your current password is not correct");
    const passwordHash = await bcrypt.hash(input.password, AUTH_LIMITS.bcryptCost);
    const updated = await User.findOneAndUpdate(
      { _id: user._id, ...atPasswordVersion(user.passwordVersion ?? 0) },
      { $set: { passwordHash }, $inc: { passwordVersion: 1 } },
      { new: true },
    );
    if (!updated) throw conflict("Your password was just changed somewhere else.");
    await notifyPasswordChanged(updated);
    return startSession(updated, meta);
  },
};
