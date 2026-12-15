import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { buttonStyles, cn } from "@/components/ui";
import { DEFAULT_SITE_CONFIG } from "@/features/site-cms/defaults";
import type { SiteConfig, SiteFaqItem } from "@/features/site-cms/types";
import { Reveal } from "./Reveal";
import { container, eyebrow, h2, lead } from "./styles";

const COMPARISON_ROWS = [
  { feature: "Syllabus tracker & unit progress", values: ["Included", "Included", "Included"] },
  { feature: "Previous-year papers & CGPA tool", values: ["Included", "Included", "Included"] },
  { feature: "75% attendance alerts & planner", values: ["Included", "Included", "Included"] },
  { feature: "AI doubt solver (web)", values: ["Limited daily", "Unlimited", "Unlimited"] },
  {
    feature: "Offline desktop AI (Win/Mac/Linux)",
    values: ["—", "7-day trial + full", "Campus-wide"],
  },
  { feature: "Writing studio & IEEE citations", values: ["Preview", "Full studio", "Full studio"] },
  { feature: "College admin & T&P placement console", values: ["—", "—", "Included"] },
];

export function Pricing({
  heading = true,
  pricing = DEFAULT_SITE_CONFIG.pricing,
}: {
  heading?: boolean;
  pricing?: SiteConfig["pricing"];
}) {
  const [annual, setAnnual] = useState(true);
  const [showCompare, setShowCompare] = useState(false);

  return (
    <section id="pricing" className={`${container} py-24`}>
      {heading && (
        <Reveal className="text-center">
          <div className={eyebrow}>{pricing.eyebrow}</div>
          <h2 className={`${h2} mt-2 mb-3`}>{pricing.title}</h2>
          <p className={lead}>{pricing.subtitle}</p>
        </Reveal>
      )}

      <div className="mt-8 flex justify-center">
        <div
          role="group"
          aria-label="Billing cycle"
          className="inline-flex items-center gap-1 rounded-full border border-line bg-card p-1 shadow-sm"
        >
          <button
            type="button"
            aria-pressed={!annual}
            onClick={() => setAnnual(false)}
            className={cn(
              "cursor-pointer rounded-full px-4 py-1.5 text-sm font-semibold transition",
              !annual ? "bg-brand text-white" : "text-mute hover:text-pri",
            )}
          >
            Monthly
          </button>
          <button
            type="button"
            aria-pressed={annual}
            onClick={() => setAnnual(true)}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold transition",
              annual ? "bg-brand text-white" : "text-mute hover:text-pri",
            )}
          >
            Annual
            {pricing.annualDiscountLabel && (
              <span className="rounded-full bg-amb px-2 py-0.5 text-[11px] font-bold text-onamb">
                {pricing.annualDiscountLabel}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] items-stretch gap-6">
        {pricing.plans.map((p, i) => {
          const displayedPrice = annual ? p.annualPrice : p.monthlyPrice;
          return (
            <Reveal key={p.id || p.name} delay={i * 90} className="h-full">
              <div
                className={`relative flex h-full flex-col rounded-3xl p-8 ${p.popular ? "bg-btn text-white shadow-glow-lg" : "border border-line bg-card"}`}
              >
                {(p.badge || p.popular) && (
                  <span
                    className={cn(
                      "absolute top-5 right-5 rounded-full px-2.5 py-[5px] text-xs font-bold",
                      p.popular ? "bg-[#ffb300] text-onamb" : "bg-soft text-pri",
                    )}
                  >
                    {p.badge || "Most popular"}
                  </span>
                )}
                <h3 className="font-display text-xl font-bold">{p.name}</h3>
                {p.tagline && (
                  <p className={`mt-1 text-xs ${p.popular ? "text-[#e6d6f5]" : "text-mute"}`}>
                    {p.tagline}
                  </p>
                )}
                <div className="my-3 font-display text-[40px] font-extrabold">
                  {displayedPrice}
                  {p.unit && <span className="text-base font-medium opacity-75"> {p.unit}</span>}
                </div>
                {p.trialNote && (
                  <p
                    className={`mb-4 text-xs font-semibold ${p.popular ? "text-[#ffc94d]" : "text-pri"}`}
                  >
                    {p.trialNote}
                  </p>
                )}
                <ul className="mb-7 space-y-2.5 text-[15px]">
                  {p.items.map((it) => (
                    <li key={it} className="flex items-start gap-2.5">
                      <Icon
                        name="check"
                        size={18}
                        strokeWidth={2.4}
                        className={`mt-0.5 shrink-0 ${p.popular ? "text-[#ffc233]" : "text-pri"}`}
                      />
                      <span className={p.popular ? "text-[#f1e6fa]" : "text-mute"}>{it}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  to={p.cta.to}
                  className={`${buttonStyles(p.popular ? "amber" : "outline")} mt-auto`}
                >
                  {p.cta.label}
                </Link>
              </div>
            </Reveal>
          );
        })}
      </div>

      {pricing.showComparison && (
        <div className="mt-10 text-center">
          <button
            type="button"
            aria-expanded={showCompare}
            onClick={() => setShowCompare((s) => !s)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-line bg-card px-5 py-2.5 text-sm font-semibold text-pri transition hover:bg-soft"
          >
            {showCompare ? "Hide full plan comparison" : "Compare all plan features"}
            <Icon name="arrow" size={15} className={showCompare ? "-rotate-90" : "rotate-90"} />
          </button>

          {showCompare && (
            <div className="mt-6 overflow-x-auto rounded-[22px] border border-line bg-card text-left shadow-glow">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead className="border-b border-line bg-bg2 text-xs font-bold tracking-wider text-mute uppercase">
                  <tr>
                    <th scope="col" className="border-r border-line px-5 py-3.5">
                      Feature
                    </th>
                    {pricing.plans.slice(0, 3).map((plan) => (
                      <th
                        key={plan.id || plan.name}
                        scope="col"
                        className="border-r border-line last:border-r-0 px-5 py-3.5"
                      >
                        {plan.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {COMPARISON_ROWS.map((row) => (
                    <tr key={row.feature} className="hover:bg-soft/30">
                      <td className="border-r border-line px-5 py-3 font-medium text-ink">
                        {row.feature}
                      </td>
                      {row.values.map((val, idx) => (
                        <td
                          key={idx}
                          className="border-r border-line last:border-r-0 px-5 py-3 text-mute"
                        >
                          {val === "Included" ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-ok">
                              <Icon name="check" size={15} strokeWidth={2.5} /> Included
                            </span>
                          ) : (
                            val
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

const COLLEGE_TOOLS = [
  ["Bulk licences", "Seats for a whole batch, managed by admins"],
  ["Placement drives", "Post drives with eligibility, track rounds"],
];

export function Colleges() {
  return (
    <section id="colleges" className="bg-bg2">
      <div className={`${container} flex flex-col items-center gap-14 py-24 lg:flex-row`}>
        <Reveal className="min-w-0 flex-1">
          <div className={eyebrow}>For colleges</div>
          <h2 className={`${h2} mt-3 mb-4`}>Give every first-year a guide from day one</h2>
          <p className={`${lead} mb-6`}>
            College admins manage licences for the whole batch. The T&amp;P cell posts placement
            drives and tracks each round.
          </p>
          <Link to="/contact" className={buttonStyles("primary", "lg")}>
            Book a college demo
          </Link>
        </Reveal>
        <div className="grid min-w-0 flex-1 grid-cols-1 gap-4 sm:grid-cols-2">
          {COLLEGE_TOOLS.map(([title, text], i) => (
            <Reveal key={title} delay={i * 80}>
              <div className="h-full rounded-[18px] border border-line bg-card p-5">
                <h3 className="font-display text-[17px] font-bold">{title}</h3>
                <p className="mt-1.5 text-sm leading-normal text-mute">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Faq({ faqs = DEFAULT_SITE_CONFIG.faqs }: { faqs?: SiteFaqItem[] }) {
  return (
    <section id="faq" className="mx-auto max-w-[860px] px-6 py-24">
      <Reveal className="text-center">
        <div className={eyebrow}>Good to know</div>
        <h2 className={`${h2} mt-3`}>Questions students ask</h2>
      </Reveal>
      <div className="mt-10 space-y-3">
        {faqs.map((f) => (
          <details key={f.q} className="group rounded-2xl border border-line bg-card px-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-semibold [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-soft text-pri transition-transform duration-300 group-open:rotate-45">
                <Icon name="plus" size={16} strokeWidth={2.4} />
              </span>
            </summary>
            <p className="pb-5 leading-relaxed text-mute">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function FinalCta({
  finalCta = DEFAULT_SITE_CONFIG.finalCta,
}: {
  finalCta?: SiteConfig["finalCta"];
}) {
  return (
    <section className={`${container} pb-20`}>
      <div className="relative flex flex-col items-start gap-8 overflow-hidden rounded-[32px] bg-night p-8 sm:p-14 lg:flex-row lg:items-center">
        <div
          className="absolute -top-[120px] right-[60px] size-[380px] animate-orbit-rev rounded-full border-2 border-dashed border-[#ffb300]/35"
          aria-hidden="true"
        />
        <div className="relative min-w-0 flex-1">
          <h2 className="mb-3 font-display text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-white sm:text-[40px]">
            {finalCta.title}
          </h2>
          <p className="text-lg text-[#d9c6ee]">{finalCta.subtitle}</p>
        </div>
        <Link
          to={finalCta.cta.to}
          className="relative rounded-[14px] bg-[#ffb300] px-7.5 py-4.5 text-[17px] font-bold text-onamb no-underline transition hover:-translate-y-0.5"
        >
          {finalCta.cta.label}
        </Link>
      </div>
    </section>
  );
}
