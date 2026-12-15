import { Types } from "mongoose";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";

const mocks = vi.hoisted(() => ({
  find: vi.fn(),
  findById: vi.fn(),
  findOne: vi.fn(),
  updateOne: vi.fn(),
  countDocuments: vi.fn(),
  sessionUpdateMany: vi.fn(),
  auditCreate: vi.fn(),
}));

vi.mock("#db", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    User: {
      find: mocks.find,
      findById: mocks.findById,
      findOne: mocks.findOne,
      updateOne: mocks.updateOne,
      countDocuments: mocks.countDocuments,
    },
    Session: { updateMany: mocks.sessionUpdateMany },
    AuditLog: { create: mocks.auditCreate },
  };
});

const app = createApp();
const adminToken = `Bearer ${signAccessToken({ sub: "a".repeat(24), role: "platformAdmin" })}`;
const userId = new Types.ObjectId().toString();

function chainUsers(list: unknown[]) {
  const chain = {
    select: () => chain,
    populate: () => chain,
    sort: () => chain,
    skip: () => chain,
    limit: () => chain,
    lean: () => Promise.resolve(list),
  };
  return chain;
}

describe("admin users suspend, archive, restore, and export", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auditCreate.mockResolvedValue({});
  });

  it("suspends an active student and revokes active sessions", async () => {
    mocks.findById.mockResolvedValueOnce({ _id: userId, role: "student" });
    mocks.updateOne.mockResolvedValueOnce({ matchedCount: 1 });
    mocks.sessionUpdateMany.mockResolvedValueOnce({ modifiedCount: 2 });

    const res = await request(app)
      .post(`/api/v1/admin/users/${userId}/suspend`)
      .set("authorization", adminToken)
      .send({ reason: "Repeated policy violation" });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ suspended: true, blocked: true });
    expect(mocks.updateOne).toHaveBeenCalledWith(
      { _id: userId },
      expect.objectContaining({
        blockedAt: expect.any(Date),
        blockedReason: "Repeated policy violation",
      }),
    );
    expect(mocks.sessionUpdateMany).toHaveBeenCalledWith(
      { userId, revokedAt: null },
      expect.objectContaining({ revokedAt: expect.any(Date) }),
    );
  });

  it("unsuspends a suspended user", async () => {
    mocks.findById.mockResolvedValueOnce({ _id: userId, role: "student" });
    mocks.updateOne.mockResolvedValueOnce({ matchedCount: 1 });

    const res = await request(app)
      .post(`/api/v1/admin/users/${userId}/unsuspend`)
      .set("authorization", adminToken);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ suspended: false, blocked: false });
    expect(mocks.updateOne).toHaveBeenCalledWith(
      { _id: userId },
      { $unset: { blockedAt: 1, blockedReason: 1 } },
    );
  });

  it("archives a user and revokes their sessions, then restores them", async () => {
    mocks.findById.mockResolvedValueOnce({ _id: userId, role: "student" });
    mocks.updateOne.mockResolvedValueOnce({ matchedCount: 1 });
    mocks.sessionUpdateMany.mockResolvedValueOnce({ modifiedCount: 1 });

    const archiveRes = await request(app)
      .post(`/api/v1/admin/users/${userId}/archive`)
      .set("authorization", adminToken);

    expect(archiveRes.status).toBe(200);
    expect(archiveRes.body.data).toEqual({ archived: true });
    expect(mocks.updateOne).toHaveBeenCalledWith(
      { _id: userId },
      { $set: { deletedAt: expect.any(Date) } },
    );

    const setOptions = vi.fn().mockResolvedValueOnce({ _id: userId, role: "student" });
    mocks.findOne.mockReturnValueOnce({ setOptions });
    mocks.updateOne.mockResolvedValueOnce({ matchedCount: 1 });

    const restoreRes = await request(app)
      .post(`/api/v1/admin/users/${userId}/restore`)
      .set("authorization", adminToken);

    expect(restoreRes.status).toBe(200);
    expect(restoreRes.body.data).toEqual({ archived: false });
    expect(setOptions).toHaveBeenCalledWith({ withDeleted: true });
    expect(mocks.updateOne).toHaveBeenCalledWith({ _id: userId }, { $set: { deletedAt: null } });
  });

  it("exports filtered users as CSV with formula-injection protection", async () => {
    mocks.find.mockReturnValueOnce(
      chainUsers([
        {
          _id: userId,
          name: '=CMD("calc")',
          email: "student@engimate.local",
          role: "student",
          isVerified: true,
          roleApproved: true,
          branchId: { name: "Computer Science & Engineering", code: "cse" },
          semester: 3,
          createdAt: "2026-12-01T10:00:00Z",
          lastLoginAt: "2026-12-10T12:00:00Z",
        },
      ]),
    );

    const res = await request(app)
      .get("/api/v1/admin/users/export?role=student")
      .set("authorization", adminToken);

    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toContain("text/csv");
    expect(res.headers["content-disposition"]).toContain('filename="engimate-users.csv"');
    expect(res.text).toContain('"\'=CMD(""calc"")"');
    expect(res.text).toContain('"student@engimate.local"');
    expect(res.text).toContain('"Computer Science & Engineering"');
    expect(res.text).toContain('"Semester 3"');
  });
});
