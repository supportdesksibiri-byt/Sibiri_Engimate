import { Router } from "express";
import { SiteConfig } from "#db";
import { asyncHandler } from "../../lib/asyncHandler";
import { audit } from "../../lib/audit";
import { ok } from "../../lib/response";
import { auth } from "../../middleware/auth";
import { requireRole } from "../../middleware/requireRole";
import { validate } from "../../middleware/validate";
import { DEFAULT_SITE_CONFIG } from "./site.defaults";
import { siteConfigSchema, type SiteConfigPayload } from "./site.schemas";

function mergeConfig(stored: unknown): SiteConfigPayload {
  const parsed = siteConfigSchema.safeParse(stored);
  if (parsed.success) return parsed.data;
  const partial = (
    stored && typeof stored === "object" ? stored : {}
  ) as Partial<SiteConfigPayload>;
  return {
    ...DEFAULT_SITE_CONFIG,
    ...partial,
    announcement: { ...DEFAULT_SITE_CONFIG.announcement, ...partial.announcement },
    hero: { ...DEFAULT_SITE_CONFIG.hero, ...partial.hero },
    showcase: { ...DEFAULT_SITE_CONFIG.showcase, ...partial.showcase },
    demo: { ...DEFAULT_SITE_CONFIG.demo, ...partial.demo },
    features: { ...DEFAULT_SITE_CONFIG.features, ...partial.features },
    spotlights: { ...DEFAULT_SITE_CONFIG.spotlights, ...partial.spotlights },
    pricing: { ...DEFAULT_SITE_CONFIG.pricing, ...partial.pricing },
    finalCta: { ...DEFAULT_SITE_CONFIG.finalCta, ...partial.finalCta },
    seo: { ...DEFAULT_SITE_CONFIG.seo, ...partial.seo },
  };
}

async function loadSiteConfig() {
  const doc = await SiteConfig.findOne({ key: "default" }).lean<{ config?: unknown }>();
  return mergeConfig(doc?.config);
}

/** Public landing page & SEO config endpoint. */
export const sitePublicRouter = Router();

sitePublicRouter.get(
  "/site",
  asyncHandler(async (_req, res) => {
    ok(res, await loadSiteConfig());
  }),
);

/** Admin CMS control over landing page sections, subscriptions, demo, and SEO. */
export const siteAdminRouter = Router();
siteAdminRouter.use(auth, requireRole("platformAdmin"));

siteAdminRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    ok(res, await loadSiteConfig());
  }),
);

siteAdminRouter.put(
  "/",
  validate({ body: siteConfigSchema }),
  asyncHandler(async (req, res) => {
    const config = req.body as SiteConfigPayload;
    await SiteConfig.findOneAndUpdate(
      { key: "default" },
      { $set: { config, updatedBy: req.user?.id } },
      { upsert: true, new: true },
    );
    audit(req, "site.update", { type: "site", id: "default" });
    ok(res, config);
  }),
);

siteAdminRouter.post(
  "/reset",
  asyncHandler(async (req, res) => {
    await SiteConfig.findOneAndUpdate(
      { key: "default" },
      { $set: { config: DEFAULT_SITE_CONFIG, updatedBy: req.user?.id } },
      { upsert: true, new: true },
    );
    audit(req, "site.reset", { type: "site", id: "default" });
    ok(res, DEFAULT_SITE_CONFIG);
  }),
);
