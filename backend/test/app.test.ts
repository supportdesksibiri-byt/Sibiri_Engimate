import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";

const app = createApp();

describe("platform", () => {
  it("GET /health is ok", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(res.headers["x-request-id"]).toBeTruthy();
  });

  it("returns the error envelope for unknown routes", async () => {
    const res = await request(app).get("/api/v1/nope");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("rejects malformed JSON with 400", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .set("content-type", "application/json")
      .send("{bad");
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("BAD_JSON");
  });

  it("sets security headers and hides x-powered-by", async () => {
    const res = await request(app).get("/health");
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["x-content-type-options"]).toBe("nosniff");
  });
});

describe("validation", () => {
  it("rejects bad registration input", async () => {
    const res = await request(app)
      .post("/api/v1/auth/register")
      .send({ name: "A", email: "nope", password: "x" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("BAD_REQUEST");
    expect(res.body.error.details.length).toBeGreaterThan(0);
  });

  it("requires DPDP consent on sign-up", async () => {
    const res = await request(app).post("/api/v1/auth/register").send({
      name: "Asha Roy",
      email: "asha@example.com",
      password: "Passw0rdOK",
      consent: false,
    });
    expect(res.status).toBe(400);
  });

  it("reset requires a reset token (closes the GyaanMate bypass)", async () => {
    const res = await request(app).post("/api/v1/auth/reset").send({ password: "Passw0rdOK" });
    expect(res.status).toBe(400);
  });

  it("strips NoSQL operators from input", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: { $gt: "" }, password: "x" });
    expect(res.status).toBe(400); // email becomes undefined after sanitising -> validation error, never reaches Mongo
  });
});

describe("authz", () => {
  it("protects private routes", async () => {
    const res = await request(app).get("/api/v1/me");
    expect(res.status).toBe(401);
  });

  it("rejects a garbage bearer token", async () => {
    const res = await request(app).get("/api/v1/me").set("authorization", "Bearer abc.def.ghi");
    expect(res.status).toBe(401);
  });

  it("unknown routes answer 404 with the standard envelope", async () => {
    const res = await request(app).get("/api/v1/planner");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });
});
