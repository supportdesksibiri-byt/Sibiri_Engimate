import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";

const mocks = vi.hoisted(() => ({ findUser: vi.fn(), takeQuestion: vi.fn() }));

vi.mock("#db", async (original) => ({
  ...(await original<object>()),
  User: { findById: mocks.findUser },
}));
vi.mock("../src/modules/ai/ai.service", async (original) => ({
  ...(await original<object>()),
  takeQuestion: mocks.takeQuestion,
}));

const app = createApp();
const student = `Bearer ${signAccessToken({ sub: "a".repeat(24), role: "student" })}`;
const make = () => request(app).post("/api/v1/me/career");

describe("career roadmap", () => {
  beforeEach(() => vi.clearAllMocks());

  it("needs a signed-in user", async () => {
    expect((await request(app).get("/api/v1/me/career")).status).toBe(401);
    expect((await make().send({})).status).toBe(401);
  });

  it("rejects a goal that is too long", async () => {
    const res = await make()
      .set("authorization", student)
      .send({ goal: "a".repeat(101) });
    expect(res.status).toBe(400);
  });

  it("asks for the branch first, without using up a question", async () => {
    mocks.findUser.mockReturnValue({ select: () => ({ lean: async () => ({}) }) });
    const res = await make().set("authorization", student).send({});
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("NO_BRANCH");
    expect(mocks.takeQuestion).not.toHaveBeenCalled();
  });
});
