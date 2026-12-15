import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import { summarise } from "../src/modules/progress/progress.service";

const app = createApp();
const id = "a".repeat(24);
const student = `Bearer ${signAccessToken({ sub: id, role: "student" })}`;

describe("syllabus progress", () => {
  it("needs a signed-in user", async () => {
    expect((await request(app).get("/api/v1/me/progress")).status).toBe(401);
    expect((await request(app).put(`/api/v1/me/progress/topics/${id}`)).status).toBe(401);
  });

  it("accepts only the three statuses", async () => {
    const res = await request(app)
      .put(`/api/v1/me/progress/topics/${id}`)
      .set("authorization", student)
      .send({ status: "finished" });
    expect(res.status).toBe(400);
  });

  it("shows 100% only when every topic is done", () => {
    expect(summarise(0, 0, 0).percent).toBe(0);
    expect(summarise(3, 1, 1)).toMatchObject({ percent: 33, notStarted: 1 });
    expect(summarise(200, 199, 0).percent).toBe(99);
    expect(summarise(4, 4, 0).percent).toBe(100);
  });
});
