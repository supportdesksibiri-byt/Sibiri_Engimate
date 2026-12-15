import { describe, expect, it, vi } from "vitest";
import bcrypt from "bcrypt";
import { Types } from "mongoose";
import { registerSchema } from "#shared";
import { authService } from "../src/modules/auth/auth.service";
import { hashOtp } from "../src/lib/crypto";
import { buildOpenApi } from "../src/openapi/registry";

const mocks = vi.hoisted(() => ({
  findUser: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  verifyUser: vi.fn(),
  findOtp: vi.fn(),
  deleteOtp: vi.fn(),
  createSession: vi.fn(),
}));

vi.mock("#db", () => ({
  User: {
    findOne: mocks.findUser,
    create: mocks.createUser,
    updateOne: mocks.updateUser,
    findOneAndUpdate: mocks.verifyUser,
  },
  OtpCode: { findOne: mocks.findOtp, deleteOne: mocks.deleteOtp },
  Session: { create: mocks.createSession },
}));
vi.mock("../src/queues", () => ({ enqueueEmail: vi.fn() }));

const account = {
  name: "Test Teacher",
  email: "teacher@example.com",
  password: "Teacher1234",
  consent: true,
  captchaToken: "captcha-token",
};

describe("public registration roles", () => {
  it("generates API documentation for student registration", () => {
    expect(buildOpenApi().paths?.["/api/v1/auth/register"]?.post?.requestBody).toBeDefined();
  });

  it("defaults to student and rejects teacher and administrator sign-up", () => {
    const student = { ...account, branch: "cse", semester: 1 };
    expect(registerSchema.parse(student).role).toBe("student");
    expect(registerSchema.safeParse({ ...student, role: "teacher" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...student, role: "platformAdmin" }).success).toBe(false);
  });

  it("preserves an existing unverified teacher account during student sign-up", async () => {
    mocks.findUser.mockResolvedValueOnce({ role: "teacher", isVerified: false });
    const input = registerSchema.parse({ ...account, branch: "cse", semester: 1 });
    await expect(authService.register(input)).rejects.toMatchObject({ code: "CONFLICT" });
    expect(mocks.createUser).not.toHaveBeenCalled();
    expect(mocks.updateUser).not.toHaveBeenCalled();
  });

  it("preserves email verification and approval for existing teacher accounts", async () => {
    const code = "123456";
    mocks.findOtp.mockResolvedValueOnce({
      codeHash: hashOtp(code, account.email, "verify"),
      attempts: 0,
      expiresAt: new Date(Date.now() + 60_000),
    });
    mocks.deleteOtp.mockResolvedValueOnce({ deletedCount: 1 });
    mocks.verifyUser.mockResolvedValue({ role: "teacher", roleApproved: false });
    await expect(authService.verifyEmail({ email: account.email, code }, {})).resolves.toEqual({
      approvalPending: true,
    });
    expect(mocks.verifyUser).toHaveBeenCalledWith(
      { email: account.email },
      { isVerified: true },
      { new: true },
    );
    expect(mocks.createSession).not.toHaveBeenCalled();

    const teacher = {
      _id: new Types.ObjectId(),
      name: account.name,
      email: account.email,
      role: "teacher",
      isVerified: true,
      roleApproved: false,
      passwordHash: await bcrypt.hash(account.password, 4),
      save: vi.fn(),
    };
    mocks.findUser.mockReturnValue({ select: () => Promise.resolve(teacher) });
    await expect(authService.login(account, {})).rejects.toMatchObject({ code: "ROLE_PENDING" });
    expect(mocks.createSession).not.toHaveBeenCalled();

    teacher.roleApproved = true;
    mocks.createSession.mockResolvedValue({ id: new Types.ObjectId().toString() });
    await expect(authService.login(account, {})).resolves.toMatchObject({
      user: { role: "teacher", isVerified: true },
      accessToken: expect.any(String),
    });
  });

  it("does not link Google to privileged or unverified accounts with a matching email", async () => {
    mocks.verifyUser.mockClear();
    const identity = {
      sub: "google-user",
      email: "student@gmail.com",
      name: "Student",
      authoritative: true,
    };
    for (const existing of [
      { role: "platformAdmin", isVerified: true },
      { role: "student", isVerified: false },
    ]) {
      mocks.findUser.mockResolvedValueOnce(null).mockResolvedValueOnce(existing);
      await expect(authService.googleLogin(identity, {})).rejects.toMatchObject({
        code: "CONFLICT",
      });
    }
    expect(mocks.verifyUser).not.toHaveBeenCalled();
  });
});
