import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import { questionQuerySchema } from "../src/modules/questions/questions.schemas";

const app = createApp();
const id = "a".repeat(24);
const bearer = (role: "student" | "platformAdmin") =>
  `Bearer ${signAccessToken({ sub: id, role })}`;

describe("previous year questions", () => {
  it("needs a signed-in user to browse", async () => {
    expect((await request(app).get(`/api/v1/subjects/${id}/questions`)).status).toBe(401);
  });

  it("lets only the platform admin add them", async () => {
    const res = await request(app)
      .post("/api/v1/admin/questions")
      .set("authorization", bearer("student"));
    expect(res.status).toBe(403);
  });

  it("rejects an incomplete paper", async () => {
    const res = await request(app)
      .post("/api/v1/admin/questions")
      .set("authorization", bearer("platformAdmin"))
      .send({ subjectId: id, year: 2023, session: "odd", questions: [] });
    expect(res.status).toBe(400);
  });

  it("reads filters from the address bar", () => {
    expect(questionQuerySchema.parse({ year: "2023", marks: "10" })).toEqual({
      year: 2023,
      marks: 10,
      page: 1,
      limit: 20,
    });
  });
});
