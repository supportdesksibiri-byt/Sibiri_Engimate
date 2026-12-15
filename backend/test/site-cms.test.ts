import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { signAccessToken } from "../src/lib/tokens";
import { DEFAULT_SITE_CONFIG } from "../src/modules/site/site.defaults";

const mocks = vi.hoisted(() => ({
  findOne: vi.fn(),
  findOneAndUpdate: vi.fn(),
  auditCreate: vi.fn(),
}));

vi.mock("#db", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    SiteConfig: {
      findOne: mocks.findOne,
      findOneAndUpdate: mocks.findOneAndUpdate,
    },
    AuditLog: { create: mocks.auditCreate },
  };
});

const app = createApp();
const token = (role: "student" | "teacher" | "platformAdmin") =>
  `Bearer ${signAccessToken({ sub: "a".repeat(24), role })}`;

describe("site CMS and SEO configuration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.auditCreate.mockResolvedValue({});
  });

  it("serves default site configuration publicly on GET /api/v1/site", async () => {
    mocks.findOne.mockReturnValueOnce({ lean: () => Promise.resolve(null) });

    const res = await request(app).get("/api/v1/site");
    expect(res.status).toBe(200);
    expect(res.body.data.seo.title).toBe(DEFAULT_SITE_CONFIG.seo.title);
    expect(res.body.data.pricing.plans.length).toBeGreaterThanOrEqual(3);
  });

  it("restricts admin site routes to platformAdmin", async () => {
    expect((await request(app).get("/api/v1/admin/site")).status).toBe(401);
    expect(
      (await request(app).get("/api/v1/admin/site").set("authorization", token("student"))).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .put("/api/v1/admin/site")
          .set("authorization", token("teacher"))
          .send(DEFAULT_SITE_CONFIG)
      ).status,
    ).toBe(403);
  });

  it("updates and resets landing & SEO config for platformAdmin", async () => {
    const custom = {
      ...DEFAULT_SITE_CONFIG,
      seo: { ...DEFAULT_SITE_CONFIG.seo, title: "EngiMate 3.0 - B.Tech Companion" },
    };
    mocks.findOneAndUpdate.mockResolvedValueOnce({ config: custom });

    const putRes = await request(app)
      .put("/api/v1/admin/site")
      .set("authorization", token("platformAdmin"))
      .send(custom);

    expect(putRes.status).toBe(200);
    expect(putRes.body.data.seo.title).toBe("EngiMate 3.0 - B.Tech Companion");
    expect(mocks.findOneAndUpdate).toHaveBeenCalledWith(
      { key: "default" },
      expect.objectContaining({ $set: expect.objectContaining({ config: custom }) }),
      { upsert: true, new: true },
    );

    mocks.findOneAndUpdate.mockResolvedValueOnce({ config: DEFAULT_SITE_CONFIG });
    const resetRes = await request(app)
      .post("/api/v1/admin/site/reset")
      .set("authorization", token("platformAdmin"));

    expect(resetRes.status).toBe(200);
    expect(resetRes.body.data.seo.title).toBe(DEFAULT_SITE_CONFIG.seo.title);
  });

  it("rejects invalid site payloads", async () => {
    const res = await request(app)
      .put("/api/v1/admin/site")
      .set("authorization", token("platformAdmin"))
      .send({ hero: {} });
    expect(res.status).toBe(400);
  });
});
