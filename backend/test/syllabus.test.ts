import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import { subjectUpdateSchema } from "../src/modules/syllabus/syllabus.schemas";

const app = createApp();
const id = "a".repeat(24);
const bearer = (role: "student" | "platformAdmin") =>
  `Bearer ${signAccessToken({ sub: id, role })}`;

describe("syllabus access", () => {
  it("needs a signed-in user to read", async () => {
    for (const path of ["/api/v1/regulations", `/api/v1/subjects/${id}`])
      expect((await request(app).get(path)).status).toBe(401);
  });

  it("lets only the platform admin change it", async () => {
    const calls = [
      ["post", "/api/v1/admin/subjects"],
      ["patch", `/api/v1/admin/units/${id}`],
      ["delete", `/api/v1/admin/topics/${id}`],
    ] as const;
    for (const [method, path] of calls) {
      expect((await request(app)[method](path)).status).toBe(401);
      const asStudent = await request(app)[method](path).set("authorization", bearer("student"));
      expect(asStudent.status).toBe(403);
    }
  });

  it("validates input", async () => {
    const res = await request(app)
      .post("/api/v1/admin/subjects")
      .set("authorization", bearer("platformAdmin"))
      .send({ code: "BS-PH101", semester: 99 });
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body.error.details)).toContain("branchIds");
  });

  it("an update changes only the fields that were sent", () => {
    expect(subjectUpdateSchema.parse({ name: "Physics" })).toEqual({ name: "Physics" });
    expect(subjectUpdateSchema.safeParse({}).success).toBe(false);
  });
});
