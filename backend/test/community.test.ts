import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";

const app = createApp();
const id = "a".repeat(24);
const bearer = (role: "student" | "teacher" | "platformAdmin") =>
  `Bearer ${signAccessToken({ sub: id, role })}`;

describe("community", () => {
  it("is only for signed-in users", async () => {
    expect((await request(app).get("/api/v1/community/questions")).status).toBe(401);
    const post = await request(app).post("/api/v1/community/questions").send({});
    expect(post.status).toBe(401);
  });

  it("checks a new question and answer", async () => {
    const send = (path: string, body: object) =>
      request(app)
        .post(`/api/v1/community${path}`)
        .set("authorization", bearer("student"))
        .send(body);
    const good = { title: "How do I find the rank?", topic: "Mathematics" };
    expect((await send("/questions", { ...good, title: "short" })).status).toBe(400);
    expect((await send("/questions", { ...good, topic: "Gossip" })).status).toBe(400);
    expect((await send(`/questions/${id}/answers`, { text: "no" })).status).toBe(400);
  });

  it("keeps the reports to the platform admin", async () => {
    for (const role of ["student", "teacher"] as const) {
      const list = await request(app)
        .get("/api/v1/admin/community/reports")
        .set("authorization", bearer(role));
      expect(list.status).toBe(403);
      const remove = await request(app)
        .delete(`/api/v1/admin/community/questions/${id}`)
        .set("authorization", bearer(role));
      expect(remove.status).toBe(403);
    }
  });
});
