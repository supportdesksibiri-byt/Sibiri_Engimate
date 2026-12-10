import { Faq, FinalCta, Pricing } from "@/components/site/sections";
import { SiteLayout } from "@/components/site/SiteLayout";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHero } from "./PageHero";

export default function PricingPage() {
  usePageMeta(
    "Pricing - EngiMate",
    "EngiMate plans for students and colleges. Start free; Student Pro adds offline desktop AI.",
  );
  return (
    <SiteLayout>
      <PageHero
        kicker="Pricing"
        title="Start free, upgrade when you need more"
        text="Paid prices will be announced before they apply. Colleges can ask us for a demo today."
      />
      <Pricing heading={false} />
      <Faq />
      <FinalCta />
    </SiteLayout>
  );
}
