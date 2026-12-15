import { Types } from "mongoose";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AUTH_LIMITS } from "#shared";
import { createApp } from "../src/app";
import { hashOtp, hashToken } from "../src/lib/crypto";
import { signResetToken, verifyResetToken } from "../src/lib/tokens";
import { authService } from "../src/modules/auth/auth.service";

const mocks = vi.hoisted(() => ({
  findUser: vi.fn(),
  findUserById: vi.fn(),
  updateUser: vi.fn(),
  findOtp: vi.fn(),
  saveOtp: vi.fn(),
  updateOtp: vi.fn(),
  deleteOtp: vi.fn(),
  findSession: vi.fn(),
  queueEmail: vi.fn(),
}));

vi.mock("#db", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  User: {
    findOne: mocks.findUser,
    findById: mocks.findUserById,
    findOneAndUpdate: mocks.updateUser,
  },
  OtpCode: {
    findOne: mocks.findOtp,
    findOneAndUpdate: mocks.saveOtp,
    updateOne: mocks.updateOtp,
    deleteOne: mocks.deleteOtp,
  },
  Session: { findById: mocks.findSession },
}));
vi.mock("bcrypt", () => ({ default: { hash: vi.fn(async () => "new-hash") } }));
vi.mock("../src/queues", () => ({ enqueueEmail: mocks.queueEmail }));

const email = "student@example.com";
const account = {
  _id: new Types.ObjectId(),
  name: "Student",
  email,
  isVerified: true,
  role: "student",
  passwordVersion: 0,
};
const code = "123456";
const app = createApp();

function codeRecord(currentCode = code) {
  return {
    _id: new Types.ObjectId(),
    codeHash: hashOtp(currentCode, email, "reset"),
    attempts: 0,
    expiresAt: new Date(Date.now() + 60_000),
    passwordVersion: 0,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.queueEmail.mockResolvedValue(undefined);
});

describe("password reset", () => {
  const resetToken = signResetToken(String(account._id), 0);

  it.each([
    ["forgot", { email: "invalid-address" }, "email"],
    ["verify-reset", { email, code: 123456 }, "code"],
    ["verify-reset", { email, code: "1234567" }, "code"],
    ["verify-reset", { email, code: "12a456" }, "code"],
    ["reset", { resetToken, password: "short" }, "password"],
    ["reset", { resetToken, password: "12345678" }, "password"],
    ["reset", { resetToken, password: "onlyletters" }, "password"],
    ["reset", { resetToken, password: `A1${"é".repeat(36)}` }, "password"],
    ["reset", { resetToken: "invalid", password: "NewPassword123" }, "resetToken"],
  ])("rejects invalid input at /%s before accessing account data", async (route, body, field) => {
    const response = await request(app).post(`/api/v1/auth/${route}`).send(body).expect(400);
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ path: field })]),
    );
    expect(mocks.findUser).not.toHaveBeenCalled();
    expect(mocks.findOtp).not.toHaveBeenCalled();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("normalizes email and surrounding code whitespace while preserving leading zeros", async () => {
    mocks.findOtp.mockResolvedValue(codeRecord("012345"));
    mocks.deleteOtp.mockResolvedValue({ deletedCount: 1 });
    mocks.findUser.mockResolvedValue(account);

    const response = await request(app)
      .post("/api/v1/auth/verify-reset")
      .send({ email: ` ${email.toUpperCase()} `, code: " 012345 " })
      .expect(200);

    expect(mocks.findOtp).toHaveBeenCalledWith({ email, purpose: "reset" });
    expect(verifyResetToken(response.body.data.resetToken).userId).toBe(String(account._id));
  });

  it("queues mail only for verified accounts and gives both requests the same result", async () => {
    mocks.findUser.mockResolvedValueOnce(null).mockResolvedValueOnce(account);
    mocks.saveOtp.mockResolvedValue({});
    await expect(authService.forgot(email)).resolves.toBeUndefined();
    expect(mocks.queueEmail).not.toHaveBeenCalled();
    await expect(authService.forgot(email)).resolves.toBeUndefined();
    expect(mocks.queueEmail).toHaveBeenCalledWith({
      type: "otp",
      purpose: "reset",
      name: account.name,
      to: email,
      code: expect.stringMatching(/^\d{6}$/),
    });
    expect(mocks.saveOtp).toHaveBeenCalledWith(
      expect.objectContaining({ email, purpose: "reset" }),
      expect.objectContaining({ $set: expect.objectContaining({ passwordVersion: 0 }) }),
      expect.anything(),
    );
  });

  it.each(["platformAdmin", "collegeAdmin"])(
    "queues the admin recovery email for the registered %s address",
    async (role) => {
      const admin = { ...account, role, email: "admin@example.org", passwordVersion: 2 };
      mocks.findUser.mockResolvedValue(admin);
      mocks.saveOtp.mockResolvedValue({});

      await authService.forgot(admin.email);

      expect(mocks.queueEmail).toHaveBeenCalledWith({
        type: "otp",
        purpose: "reset",
        to: admin.email,
        name: admin.name,
        code: expect.stringMatching(/^\d{6}$/),
        admin: true,
      });
    },
  );

  it("consumes an OTP once and permits just one password update for the grant", async () => {
    const record = codeRecord();
    mocks.findOtp.mockResolvedValue(record);
    mocks.deleteOtp
      .mockResolvedValueOnce({ deletedCount: 1 })
      .mockResolvedValueOnce({ deletedCount: 0 });
    mocks.findUser.mockResolvedValue(account);
    const { resetToken } = await authService.verifyReset({ email, code });
    expect(verifyResetToken(resetToken)).toEqual({
      userId: String(account._id),
      passwordVersion: 0,
    });
    await expect(authService.verifyReset({ email, code })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });

    mocks.updateUser
      .mockResolvedValueOnce({ ...account, passwordVersion: 1 })
      .mockResolvedValueOnce(null);
    await authService.reset({ resetToken, password: "NewPassword123" });
    await expect(
      authService.reset({ resetToken, password: "NewPassword123" }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(mocks.updateUser).toHaveBeenCalledWith(
      expect.objectContaining({
        _id: String(account._id),
        $or: [{ passwordVersion: 0 }, { passwordVersion: { $exists: false } }],
      }),
      expect.objectContaining({ $inc: { passwordVersion: 1 } }),
      { new: true },
    );
    expect(mocks.queueEmail).toHaveBeenCalledTimes(1);
  });

  it("counts incorrect codes and rejects expired codes or exhausted attempts", async () => {
    mocks.findOtp
      .mockResolvedValueOnce(codeRecord())
      .mockResolvedValueOnce({ ...codeRecord(), expiresAt: new Date(0) })
      .mockResolvedValueOnce({ ...codeRecord(), attempts: AUTH_LIMITS.otpMaxAttempts });

    await expect(authService.verifyReset({ email, code: "123457" })).rejects.toThrow(
      "Incorrect code",
    );
    expect(mocks.updateOtp).toHaveBeenCalledWith(
      expect.objectContaining({ attempts: { $lt: AUTH_LIMITS.otpMaxAttempts } }),
      { $inc: { attempts: 1 } },
    );
    await expect(authService.verifyReset({ email, code })).rejects.toThrow("Code expired");
    await expect(authService.verifyReset({ email, code })).rejects.toThrow(
      "Too many wrong attempts",
    );
    expect(mocks.deleteOtp).not.toHaveBeenCalled();
    expect(mocks.findUser).not.toHaveBeenCalled();
  });

  it("rejects a code and a refresh session issued before a password change", async () => {
    const updated = { ...account, passwordVersion: 1 };
    mocks.findOtp.mockResolvedValue(codeRecord());
    mocks.deleteOtp.mockResolvedValue({ deletedCount: 1 });
    mocks.findUser.mockResolvedValue(updated);
    await expect(authService.verifyReset({ email, code })).rejects.toMatchObject({
      code: "BAD_REQUEST",
    });

    const save = vi.fn();
    const sessionId = new Types.ObjectId().toString();
    const secret = "session-secret";
    mocks.findSession.mockResolvedValue({
      userId: account._id,
      refreshTokenHash: hashToken(secret),
      expiresAt: new Date(Date.now() + 60_000),
      save,
    });
    mocks.findUserById.mockResolvedValue(updated);
    await expect(authService.refresh(`${sessionId}.${secret}`, {})).rejects.toMatchObject({
      code: "UNAUTHORIZED",
    });
    expect(save).not.toHaveBeenCalled();
  });
});
