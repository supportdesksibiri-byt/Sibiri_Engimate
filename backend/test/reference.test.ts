import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import { isPlain } from "../src/modules/items/items.routes";
import { library, referenceBranchFor } from "../src/modules/reference/reference.service";

const app = createApp();
const auth = `Bearer ${signAccessToken({ sub: "a".repeat(24), role: "student" })}`;

describe("reference library", () => {
  it("maps our branches to a reference group", () => {
    expect(referenceBranchFor("cse", "computing")).toBe("computer");
    expect(referenceBranchFor("ece", "electronics-electrical")).toBe("electronics");
    expect(referenceBranchFor("me", "mechanical")).toBe("mechanical");
    expect(referenceBranchFor("biotech", "process-life-sciences")).toBe("biomedical");
    expect(referenceBranchFor(undefined, undefined)).toBeNull();
  });

  it("has content for every kind and every branch", () => {
    for (const branch of ["mechanical", "computer", "civil", "instrumentation"] as const) {
      for (const kind of [
        "standards",
        "certifications",
        "competitions",
        "ideas",
        "books",
        "software",
        "jobs",
        "trends",
      ] as const) {
        expect(library(kind, branch, {}).length, `${branch} ${kind}`).toBeGreaterThan(0);
      }
    }
  });

  it("filters by search, level and free software", () => {
    expect(library("standards", "mechanical", { q: "gd&t" }).length).toBeGreaterThan(0);
    expect(library("standards", "mechanical", { q: "zzzzzz" })).toEqual([]);
    const ideas = library("ideas", "computer", { level: "Expert" });
    expect(ideas.length).toBeGreaterThan(0);
    expect(ideas.every((i) => "level" in i && i.level === "Expert")).toBe(true);
    const free = library("software", "mechanical", { free: true });
    expect(free.every((s) => "license" in s && /^free/i.test(s.license))).toBe(true);
    expect(library("certifications", "computer", { level: "Beginner" }).length).toBeGreaterThan(0);
  });

  it("is only for signed-in users", async () => {
    expect((await request(app).get("/api/v1/reference/standards")).status).toBe(401);
    expect((await request(app).get("/api/v1/me/items/saved")).status).toBe(401);
    expect(
      (await request(app).get("/api/v1/reference/nothing").set("authorization", auth)).status,
    ).toBe(400);
    expect(
      (
        await request(app)
          .get("/api/v1/reference/standards?branch=magic")
          .set("authorization", auth)
      ).status,
    ).toBe(400);
  });
});

describe("saved items", () => {
  it("accepts plain data only", () => {
    expect(isPlain({ a: 1, b: ["x", { c: true }] })).toBe(true);
    expect(isPlain({ $set: { a: 1 } })).toBe(false);
    expect(isPlain({ "a.b": 1 })).toBe(false);
    expect(isPlain(JSON.parse('{"__proto__":{"x":1}}'))).toBe(false);
    let deep: unknown = 1;
    for (let i = 0; i < 12; i++) deep = { x: deep };
    expect(isPlain(deep)).toBe(false);
  });

  it("checks the kind and the body", async () => {
    const post = (path: string, body: object) =>
      request(app).post(`/api/v1/me/items${path}`).set("authorization", auth).send(body);
    expect((await post("/nonsense", { data: {} })).status).toBe(400);
    expect((await post("/saved", {})).status).toBe(400);
    expect((await post("/saved", { data: {} })).status).toBe(400);
    expect((await post("/saved", { data: "text" })).status).toBe(400);
  });
});
