import { z } from "zod";

const optionalUrl = z
  .string()
  .trim()
  .max(500)
  .refine(
    (v) => !v || v.startsWith("/") || /^https?:\/\//i.test(v),
    "Use a relative path (/) or https:// URL",
  );

const ctaSchema = z.object({
  label: z.string().trim().min(1).max(60),
  to: z.string().trim().min(1).max(300),
});

const featureItemSchema = z.object({
  icon: z.enum([
    "book",
    "exam",
    "chat",
    "flask",
    "cal",
    "pen",
    "users",
    "rocket",
    "briefcase",
    "heart",
    "gear",
    "compass",
    "nodes",
    "mic",
    "chart",
  ]),
  title: z.string().trim().min(1).max(80),
  text: z.string().trim().min(1).max(260),
});

const planSchema = z.object({
  id: z.string().trim().min(1).max(40),
  name: z.string().trim().min(1).max(60),
  tagline: z.string().trim().max(120).default(""),
  monthlyPrice: z.string().trim().min(1).max(40),
  annualPrice: z.string().trim().min(1).max(40),
  unit: z.string().trim().max(40).default(""),
  badge: z.string().trim().max(40).default(""),
  trialNote: z.string().trim().max(80).default(""),
  popular: z.boolean().default(false),
  items: z.array(z.string().trim().min(1).max(120)).min(1).max(12),
  cta: ctaSchema,
});

const faqItemSchema = z.object({
  q: z.string().trim().min(1).max(200),
  a: z.string().trim().min(1).max(800),
});

export const siteConfigSchema = z.object({
  announcement: z.object({
    enabled: z.boolean(),
    text: z.string().trim().max(180),
    ctaLabel: z.string().trim().max(50),
    ctaTo: z.string().trim().max(200),
  }),
  hero: z.object({
    eyebrow: z.string().trim().min(1).max(120),
    headlineLead: z.string().trim().min(1).max(140),
    headlineHighlight: z.string().trim().min(1).max(60),
    headlineMiddle: z.string().trim().max(40),
    headlineAmber: z.string().trim().min(1).max(60),
    subtitle: z.string().trim().min(1).max(400),
    primaryCta: ctaSchema,
    secondaryCta: ctaSchema,
    launchNote: z.string().trim().max(220),
  }),
  showcase: z.object({
    enabled: z.boolean(),
    eyebrow: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(140),
    subtitle: z.string().trim().min(1).max(320),
    imageUrl: optionalUrl,
    secondaryImageUrl: optionalUrl,
    videoUrl: optionalUrl,
    videoPosterUrl: optionalUrl,
    cta: ctaSchema,
  }),
  demo: z.object({
    enabled: z.boolean(),
    eyebrow: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(140),
    subtitle: z.string().trim().min(1).max(320),
    freeUseBadge: z.string().trim().max(80),
    cta: ctaSchema,
  }),
  features: z.object({
    eyebrow: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(140),
    subtitle: z.string().trim().min(1).max(320),
    items: z.array(featureItemSchema).min(1).max(12),
  }),
  spotlights: z.object({
    aiEyebrow: z.string().trim().min(1).max(60),
    aiTitle: z.string().trim().min(1).max(120),
    aiText: z.string().trim().min(1).max(300),
    aiCta: ctaSchema,
    studioEyebrow: z.string().trim().min(1).max(60),
    studioTitle: z.string().trim().min(1).max(120),
    studioText: z.string().trim().min(1).max(300),
    studioTags: z.array(z.string().trim().min(1).max(40)).min(1).max(8),
    studioCta: ctaSchema,
  }),
  pricing: z.object({
    eyebrow: z.string().trim().min(1).max(80),
    title: z.string().trim().min(1).max(120),
    subtitle: z.string().trim().min(1).max(260),
    annualDiscountLabel: z.string().trim().max(60),
    showComparison: z.boolean(),
    plans: z.array(planSchema).min(1).max(5),
  }),
  faqs: z.array(faqItemSchema).min(1).max(20),
  finalCta: z.object({
    title: z.string().trim().min(1).max(140),
    subtitle: z.string().trim().min(1).max(220),
    cta: ctaSchema,
  }),
  seo: z.object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().min(1).max(320),
    keywords: z.string().trim().max(400),
    ogTitle: z.string().trim().min(1).max(120),
    ogDescription: z.string().trim().min(1).max(320),
    ogImage: optionalUrl,
    canonicalBaseUrl: optionalUrl,
    robots: z.enum(["index, follow", "noindex, nofollow"]),
  }),
});

export type SiteConfigPayload = z.infer<typeof siteConfigSchema>;
