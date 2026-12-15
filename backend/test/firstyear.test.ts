import { readFileSync } from "node:fs";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";

const app = createApp();
const student = `Bearer ${signAccessToken({ sub: "a".repeat(24), role: "student" })}`;

describe("first-year help", () => {
  it("needs a signed-in user", async () => {
    for (const path of ["/api/v1/guides", "/api/v1/glossary", "/api/v1/me/checklist"])
      expect((await request(app).get(path)).status).toBe(401);
  });

  it("lets only the platform admin write", async () => {
    for (const path of ["guides", "glossary", "checklist"]) {
      const res = await request(app).post(`/api/v1/admin/${path}`).set("authorization", student);
      expect(res.status).toBe(403);
    }
  });

  it("starter content has no repeated entries", () => {
    const c = JSON.parse(readFileSync("scripts/first-year-content.json", "utf8"));
    const unique = (values: string[]) => new Set(values.map((v) => v.toLowerCase())).size;
    expect(unique(c.guides.map((g: { slug: string }) => g.slug))).toBe(c.guides.length);
    expect(unique(c.glossary.map((g: { term: string }) => g.term))).toBe(c.glossary.length);
    expect(unique(c.checklist.map((g: { title: string }) => g.title))).toBe(c.checklist.length);
  });
});
