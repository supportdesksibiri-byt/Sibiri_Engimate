import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";

const app = createApp();
const student = `Bearer ${signAccessToken({ sub: "a".repeat(24), role: "student" })}`;
const ask = () => request(app).post("/api/v1/me/viva");

describe("viva practice", () => {
  it("needs a signed-in user", async () => {
    expect((await ask().send({})).status).toBe(401);
  });

  it("rejects a missing, too short or too long experiment name", async () => {
    for (const body of [{}, { experiment: " a " }, { experiment: "a".repeat(121) }])
      expect((await ask().set("authorization", student).send(body)).status).toBe(400);
  });
});
