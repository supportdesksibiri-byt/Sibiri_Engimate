import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import { PROMPTS } from "../src/modules/english/prompts";

const app = createApp();
const student = `Bearer ${signAccessToken({ sub: "a".repeat(24), role: "student" })}`;

describe("english practice", () => {
  it("needs a signed-in user", async () => {
    expect((await request(app).get("/api/v1/me/english/prompts")).status).toBe(401);
  });

  it("lists practice tasks with unique ids", async () => {
    const res = await request(app).get("/api/v1/me/english/prompts").set("authorization", student);
    expect(res.body.data).toHaveLength(PROMPTS.length);
    expect(new Set(PROMPTS.map((p) => p.id)).size).toBe(PROMPTS.length);
  });

  it("rejects an answer that is too short", async () => {
    const res = await request(app)
      .post("/api/v1/me/english/attempts")
      .set("authorization", student)
      .send({ promptId: "daily-routine", answer: "ok" });
    expect(res.status).toBe(400);
  });
});
