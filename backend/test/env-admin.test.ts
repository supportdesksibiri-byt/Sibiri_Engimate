import bcrypt from "bcrypt";
import { Types } from "mongoose";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { signAccessToken, signResetToken } from "../src/lib/tokens";
import { authService } from "../src/modules/auth/auth.service";
import { bootstrapEnvAdminOnStartup } from "../src/modules/auth/envAdmin";

const mocks = vi.hoisted(() => ({
  findUser: vi.fn(),
  updateUser: vi.fn(),
  createUser: vi.fn(),
  createSession: vi.fn(),
}));

vi.mock("#db", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    User: {
      findOne: mocks.findUser,
      findOneAndUpdate: mocks.updateUser,
      create: mocks.createUser,
    },
    Session: {
      create: mocks.createSession,
    },
  };
});

vi.mock("../src/queues", () => ({ enqueueEmail: async () => undefined }));

const app = createApp();
const bearer = (role: "student" | "teacher" | "platformAdmin") =>
  `Bearer ${signAccessToken({ sub: "a".repeat(24), role })}`;

describe("env-backed platform admin authentication", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    env.ADMIN_NAME = "EngiMate Admin";
    env.ADMIN_EMAIL = "admin@engimate.local";
    env.ADMIN_PASSWORD = "EnvAdminPassword123";
  });

  it("provisions and logs in the platform admin when credentials match .env", async () => {
    const adminDoc = {
      _id: new Types.ObjectId(),
      name: "EngiMate Admin",
      email: "admin@engimate.local",
      role: "platformAdmin",
      roleApproved: true,
      isVerified: true,
      save: vi.fn(),
    };
    mocks.findUser.mockReturnValue({ select: () => Promise.resolve(null) });
    mocks.createUser.mockImplementationOnce(async ({ passwordHash }) => ({
      ...adminDoc,
      passwordHash,
    }));
    mocks.createSession.mockResolvedValueOnce({ id: new Types.ObjectId().toString() });

    const result = await authService.login(
      {
        email: "admin@engimate.local",
        password: "EnvAdminPassword123",
        captchaToken: "ok",
      },
      {},
    );

    expect(mocks.createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "EngiMate Admin",
        email: "admin@engimate.local",
        role: "platformAdmin",
        roleApproved: true,
        isVerified: true,
      }),
    );
    expect(result.user.role).toBe("platformAdmin");
    expect(result.accessToken).toEqual(expect.any(String));
  });

  it("keeps an emailed admin password reset after restart and rejects the bootstrap password", async () => {
    const admin = {
      _id: new Types.ObjectId(),
      name: env.ADMIN_NAME,
      email: env.ADMIN_EMAIL,
      role: "platformAdmin",
      roleApproved: true,
      isVerified: true,
      passwordVersion: 0,
      passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 4),
      save: vi.fn(),
    };
    mocks.updateUser.mockImplementationOnce(async (_filter, update) => {
      admin.passwordHash = update.$set.passwordHash;
      admin.passwordVersion += update.$inc.passwordVersion;
      return admin;
    });
    mocks.findUser.mockReturnValue({ select: () => Promise.resolve(admin) });
    mocks.createSession.mockResolvedValueOnce({ id: new Types.ObjectId().toString() });

    const password = "ResetAdminPassword123";
    await authService.reset({ resetToken: signResetToken(String(admin._id), 0), password });
    await bootstrapEnvAdminOnStartup();

    await expect(
      authService.login(
        { email: admin.email, password: env.ADMIN_PASSWORD, captchaToken: "ok" },
        {},
      ),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    await expect(
      authService.login({ email: admin.email, password, captchaToken: "ok" }, {}),
    ).resolves.toMatchObject({ user: { role: "platformAdmin" } });
    expect(mocks.createUser).not.toHaveBeenCalled();
    expect(mocks.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ passwordVersion: 1 }),
    );
  });

  it("rejects an incorrect password even when the email matches ADMIN_EMAIL", async () => {
    mocks.findUser.mockReturnValueOnce({ select: () => Promise.resolve(null) });

    await expect(
      authService.login(
        {
          email: "admin@engimate.local",
          password: "WrongPassword123",
          captchaToken: "ok",
        },
        {},
      ),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(mocks.createUser).not.toHaveBeenCalled();
    expect(mocks.createSession).not.toHaveBeenCalled();
  });

  it("does not elevate an existing non-admin account that shares ADMIN_EMAIL", async () => {
    const student = {
      _id: new Types.ObjectId(),
      email: "admin@engimate.local",
      role: "student",
      isVerified: true,
      roleApproved: true,
      passwordHash: undefined,
    };
    mocks.findUser.mockReturnValueOnce({ select: () => Promise.resolve(student) });

    await expect(
      authService.login(
        {
          email: "admin@engimate.local",
          password: "EnvAdminPassword123",
          captchaToken: "ok",
        },
        {},
      ),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(mocks.createUser).not.toHaveBeenCalled();
  });

  it("protects /api/v1/admin/overview for platform admins only", async () => {
    expect((await request(app).get("/api/v1/admin/overview")).status).toBe(401);
    expect(
      (await request(app).get("/api/v1/admin/overview").set("authorization", bearer("student")))
        .status,
    ).toBe(403);
    expect(
      (await request(app).get("/api/v1/admin/overview").set("authorization", bearer("teacher")))
        .status,
    ).toBe(403);
  });
});
