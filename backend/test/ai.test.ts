import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";

const app = createApp();
const student = `Bearer ${signAccessToken({ sub: "a".repeat(24), role: "student" })}`;

describe("AI doubt solver", () => {
  it("needs a signed-in user", async () => {
    expect((await request(app).post("/api/v1/me/ai/ask")).status).toBe(401);
    expect((await request(app).get("/api/v1/me/ai/conversations")).status).toBe(401);
  });

  it("rejects an empty or oversized question", async () => {
    for (const question of ["", "x".repeat(2001)]) {
      const res = await request(app)
        .post("/api/v1/me/ai/ask")
        .set("authorization", student)
        .send({ question });
      expect(res.status).toBe(400);
    }
  });
});
