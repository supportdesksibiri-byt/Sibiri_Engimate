import { Types } from "mongoose";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import { authService } from "../src/modules/auth/auth.service";

const mocks = vi.hoisted(() => ({
  findById: vi.fn(),
  update: vi.fn(),
  createSession: vi.fn(),
  queueEmail: vi.fn(),
}));

vi.mock("#db", async (original) => ({
  ...(await original<object>()),
  User: {
    findById: mocks.findById,
    findOneAndUpdate: mocks.update,
    findByIdAndUpdate: mocks.update,
  },
  Session: { create: mocks.createSession },
}));
vi.mock("bcrypt", () => ({
  default: {
    hash: vi.fn(async () => "new-hash"),
    compare: vi.fn(async (typed: string) => typed === "OldPass123"),
  },
}));
vi.mock("../src/queues", async (original) => ({
  ...(await original<object>()),
  enqueueEmail: mocks.queueEmail,
}));

const account = {
  _id: new Types.ObjectId(),
  name: "Priya",
  email: "priya@example.com",
  role: "student",
  isVerified: true,
  passwordVersion: 2,
};
const found = (user: object | null) => mocks.findById.mockReturnValue({ select: async () => user });
const change = (currentPassword: string) =>
  authService.changePassword(String(account._id), { currentPassword, password: "NewPass123" }, {});

beforeEach(() => {
  vi.clearAllMocks();
  found({ ...account, passwordHash: "old-hash" });
  mocks.update.mockResolvedValue({ ...account, passwordVersion: 3 });
  mocks.createSession.mockResolvedValue({ id: "s1" });
  mocks.queueEmail.mockResolvedValue(undefined);
});

describe("change password", () => {
  it("saves the new one, signs out other devices and keeps this one", async () => {
    const result = await change("OldPass123");
    expect(mocks.update.mock.calls[0]![1]).toEqual({
      $set: { passwordHash: "new-hash" },
      $inc: { passwordVersion: 1 },
    });
    expect(mocks.createSession.mock.calls[0]![0]).toMatchObject({ passwordVersion: 3 });
    expect(result.refreshToken).toMatch(/^s1\./);
    expect(mocks.queueEmail).toHaveBeenCalledWith(
      expect.objectContaining({ type: "password-changed" }),
    );
  });

  it("refuses a wrong current password", async () => {
    await expect(change("guess")).rejects.toThrow("not correct");
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("explains what to do for a Google account", async () => {
    found(account);
    await expect(change("anything")).rejects.toThrow("Google");
  });
});

describe("settings routes", () => {
  const app = createApp();
  const token = `Bearer ${signAccessToken({ sub: String(account._id), role: "student" })}`;

  it("need a signed-in user", async () => {
    expect((await request(app).patch("/api/v1/me/profile")).status).toBe(401);
    expect((await request(app).post("/api/v1/me/password")).status).toBe(401);
  });

  it("reject a weak or unchanged password and an empty name", async () => {
    for (const password of ["short1", "onlyletters", "OldPass123"]) {
      const res = await request(app)
        .post("/api/v1/me/password")
        .set("authorization", token)
        .send({ currentPassword: "OldPass123", password });
      expect(res.status).toBe(400);
    }
    const res = await request(app)
      .patch("/api/v1/me/profile")
      .set("authorization", token)
      .send({ name: " ", language: "en" });
    expect(res.status).toBe(400);
  });

  it("saves extended student profile details via /me/profile", async () => {
    mocks.update.mockResolvedValueOnce({
      ...account,
      name: "Priya Sen",
      language: "bn",
      profile: {
        phone: "+91 90000 00000",
        about: "First-year ECE student",
        skills: ["C", "Circuits"],
        links: { github: "https://github.com/priya" },
      },
    });
    const res = await request(app)
      .patch("/api/v1/me/profile")
      .set("authorization", token)
      .send({
        name: "Priya Sen",
        language: "bn",
        phone: "+91 90000 00000",
        about: "First-year ECE student",
        skills: ["C", "Circuits"],
        links: { github: "https://github.com/priya" },
      });
    expect(res.status).toBe(200);
    expect(res.body.data.profile).toMatchObject({
      phone: "+91 90000 00000",
      skills: ["C", "Circuits"],
      links: { github: "https://github.com/priya" },
    });
  });
});
