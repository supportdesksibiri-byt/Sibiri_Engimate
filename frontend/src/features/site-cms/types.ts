import type { IconName } from "@/components/brand/Icon";

export type SiteCta = { label: string; to: string };

export type SiteFeatureItem = {
  icon: IconName;
  title: string;
  text: string;
};

export type SitePlan = {
  id: string;
  name: string;
  tagline: string;
  monthlyPrice: string;
  annualPrice: string;
  unit: string;
  badge: string;
  trialNote: string;
  popular: boolean;
  items: string[];
  cta: SiteCta;
};

export type SiteFaqItem = {
  q: string;
  a: string;
};

export type SiteConfig = {
  announcement: {
    enabled: boolean;
    text: string;
    ctaLabel: string;
    ctaTo: string;
  };
  hero: {
    eyebrow: string;
    headlineLead: string;
    headlineHighlight: string;
    headlineMiddle: string;
    headlineAmber: string;
    subtitle: string;
    primaryCta: SiteCta;
    secondaryCta: SiteCta;
    launchNote: string;
  };
  showcase: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    imageUrl: string;
    secondaryImageUrl: string;
    videoUrl: string;
    videoPosterUrl: string;
    cta: SiteCta;
  };
  demo: {
    enabled: boolean;
    eyebrow: string;
    title: string;
    subtitle: string;
    freeUseBadge: string;
    cta: SiteCta;
  };
  features: {
    eyebrow: string;
    title: string;
    subtitle: string;
    items: SiteFeatureItem[];
  };
  spotlights: {
    aiEyebrow: string;
    aiTitle: string;
    aiText: string;
    aiCta: SiteCta;
    studioEyebrow: string;
    studioTitle: string;
    studioText: string;
    studioTags: string[];
    studioCta: SiteCta;
  };
  pricing: {
    eyebrow: string;
    title: string;
    subtitle: string;
    annualDiscountLabel: string;
    showComparison: boolean;
    plans: SitePlan[];
  };
  faqs: SiteFaqItem[];
  finalCta: {
    title: string;
    subtitle: string;
    cta: SiteCta;
  };
  seo: {
    title: string;
    description: string;
    keywords: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    canonicalBaseUrl: string;
    robots: "index, follow" | "noindex, nofollow";
  };
};
