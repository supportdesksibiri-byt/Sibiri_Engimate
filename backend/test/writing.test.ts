import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";

const app = createApp();
const student = `Bearer ${signAccessToken({ sub: "a".repeat(24), role: "student" })}`;
const check = () => request(app).post("/api/v1/me/writing/check");

describe("writing check", () => {
  it("needs a signed-in user", async () => {
    expect((await check().send({})).status).toBe(401);
  });

  it("rejects text that is too short, too long or of an unknown kind", async () => {
    for (const body of [
      { kind: "email", text: "Hi" },
      { kind: "email", text: "a".repeat(4001) },
      { kind: "poem", text: "a".repeat(100) },
    ])
      expect((await check().set("authorization", student).send(body)).status).toBe(400);
  });
});
