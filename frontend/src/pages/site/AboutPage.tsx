import { FinalCta } from "@/components/site/sections";
import { Reveal } from "@/components/site/Reveal";
import { SiteLayout } from "@/components/site/SiteLayout";
import { container } from "@/components/site/styles";
import { BRANCH_COUNT } from "@/content/product";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHero } from "./PageHero";

const BLOCKS = [
  {
    title: "The problem",
    text: "Students juggle one site for notes, another for previous-year papers, WhatsApp groups for updates, YouTube for videos and a job portal for internships. Most career apps focus only on computer science.",
  },
  {
    title: "Our answer",
    text: `One guide that knows your branch, university and semester and tells you what to do this week, for all ${BRANCH_COUNT} branches, on the web and as an offline desktop app.`,
  },
  {
    title: "What we build on",
    text: "EngiMate brings together two projects: the GyaanMate web platform and the EngiMate offline desktop AI assistant, with a new academic writing studio.",
  },
  {
    title: "What we stand for",
    text: "Help students learn rather than copy, keep their data private, and make good guidance work even with a weak internet connection.",
  },
];

export default function AboutPage() {
  usePageMeta(
    "About - EngiMate",
    "EngiMate is built by SIBIRI Innovation in Kolkata to guide every B.Tech student from day one to placement.",
  );
  return (
    <SiteLayout>
      <PageHero
        kicker="About us"
        title="Built in Kolkata for engineering students"
        text="EngiMate is a product of SIBIRI Innovation (OPC) Pvt Ltd."
      />
      <section className={`${container} grid gap-5 py-20 md:grid-cols-2`}>
        {BLOCKS.map((b, i) => (
          <Reveal key={b.title} delay={(i % 2) * 90} className="h-full">
            <div className="h-full rounded-[22px] border border-line bg-card p-8">
              <h2 className="font-display text-2xl font-bold">{b.title}</h2>
              <p className="mt-3 leading-relaxed text-mute">{b.text}</p>
            </div>
          </Reveal>
        ))}
      </section>
      <FinalCta />
    </SiteLayout>
  );
}
