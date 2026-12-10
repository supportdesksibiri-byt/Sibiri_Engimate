import { Colleges, FinalCta } from "@/components/site/sections";
import { Reveal } from "@/components/site/Reveal";
import { SiteLayout } from "@/components/site/SiteLayout";
import { container, h2 } from "@/components/site/styles";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHero } from "./PageHero";

const ROLES = [
  {
    role: "College admins",
    points: [
      "Approve mentor accounts",
      "Manage seats and licences",
      "Publish notices and checklists",
      "Keep your college's data separate from others",
    ],
  },
  {
    role: "T&P cell",
    points: [
      "Post placement drives with eligibility",
      "Track students through each round",
      "Support career preparation from first year",
    ],
  },
];

export default function CollegesPage() {
  usePageMeta(
    "For colleges - EngiMate",
    "Give every first-year a guide from day one with bulk licences and placement drives.",
  );
  return (
    <SiteLayout>
      <PageHero
        kicker="For colleges"
        title="Help your first-years start strong"
        text="We are looking for partner colleges in West Bengal, with faculty to help review academic content."
      />
      <section className={`${container} py-20`}>
        <h2 className={`${h2} text-center`}>What each role gets</h2>
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {ROLES.map((r, i) => (
            <Reveal key={r.role} delay={i * 90} className="h-full">
              <div className="h-full rounded-[22px] border border-line bg-card p-7">
                <h3 className="font-display text-xl font-bold text-pri">{r.role}</h3>
                <ul className="mt-4 list-disc space-y-2.5 pl-5 text-[15px] text-mute marker:text-amb">
                  {r.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-mute">
          College tools roll out in phases. EngiMate does not replace your ERP, official attendance
          records or admissions system.
        </p>
      </section>
      <Colleges />
      <div className="pt-20">
        <FinalCta />
      </div>
    </SiteLayout>
  );
}
