import { Faq, FinalCta, Pricing } from "@/components/site/sections";
import { SiteLayout } from "@/components/site/SiteLayout";
import { useSiteConfig } from "@/features/site-cms/api";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHero } from "./PageHero";

export default function PricingPage() {
  const site = useSiteConfig();
  usePageMeta(
    "Pricing - EngiMate",
    "EngiMate plans for students and colleges. Start free; Student Pro adds offline desktop AI.",
    {
      keywords: site.seo.keywords,
      robots: site.seo.robots,
    },
  );
  return (
    <SiteLayout>
      <PageHero
        kicker={site.pricing.eyebrow}
        title="Start free, upgrade when you need more"
        text={site.pricing.subtitle}
      />
      <Pricing heading={false} pricing={site.pricing} />
      <Faq faqs={site.faqs} />
      <FinalCta finalCta={site.finalCta} />
    </SiteLayout>
  );
}
