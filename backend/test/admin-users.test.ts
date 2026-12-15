import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";

const app = createApp();
const id = "a".repeat(24);
const bearer = (role: "student" | "teacher" | "platformAdmin") =>
  `Bearer ${signAccessToken({ sub: id, role })}`;

describe("admin user management", () => {
  it("is closed to everyone but the platform admin", async () => {
    expect((await request(app).get("/api/v1/admin/users")).status).toBe(401);
    for (const role of ["student", "teacher"] as const) {
      for (const action of [
        "approve",
        "reject",
        "block",
        "unblock",
        "suspend",
        "unsuspend",
        "archive",
        "restore",
      ]) {
        const res = await request(app)
          .post(`/api/v1/admin/users/${id}/${action}`)
          .set("authorization", bearer(role));
        expect(res.status).toBe(403);
      }
      expect(
        (await request(app).get("/api/v1/admin/users/export").set("authorization", bearer(role)))
          .status,
      ).toBe(403);
    }
  });

  it("lets only the platform admin create a teacher", async () => {
    const send = (role: "student" | "teacher") =>
      request(app).post("/api/v1/admin/users/teachers").set("authorization", bearer(role)).send({});
    expect((await send("student")).status).toBe(403);
    expect((await send("teacher")).status).toBe(403);
  });

  it("refuses a teacher with a weak password", async () => {
    const res = await request(app)
      .post("/api/v1/admin/users/teachers")
      .set("authorization", bearer("platformAdmin"))
      .send({ name: "Anil Sen", email: "anil@example.com", password: "short" });
    expect(res.status).toBe(400);
  });

  it("needs a reason to block or suspend", async () => {
    for (const action of ["block", "suspend"]) {
      const res = await request(app)
        .post(`/api/v1/admin/users/${id}/${action}`)
        .set("authorization", bearer("platformAdmin"))
        .send({});
      expect(res.status).toBe(400);
    }
  });

  it("rejects invalid status filters", async () => {
    const res = await request(app)
      .get("/api/v1/admin/users?status=unknown")
      .set("authorization", bearer("platformAdmin"));
    expect(res.status).toBe(400);
  });
});
