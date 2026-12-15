import { useState } from "react";
import { Link } from "react-router-dom";
import { CoachChecklist, useChecklist } from "@/components/brand/CoachChecklist";
import { Icon, type IconName } from "@/components/brand/Icon";
import { FeatureOrbit } from "@/components/site/FeatureOrbit";
import { InteractiveDemo } from "@/components/site/InteractiveDemo";
import { Reveal } from "@/components/site/Reveal";
import { Colleges, Faq, FinalCta, Pricing } from "@/components/site/sections";
import { ShowcaseMedia } from "@/components/site/ShowcaseMedia";
import { SiteLayout } from "@/components/site/SiteLayout";
import { container, eyebrow, h2, lead, lift } from "@/components/site/styles";
import { buttonStyles, cn } from "@/components/ui";
import {
  BRANCH_COUNT,
  BRANCH_FAMILIES,
  COMMON_SUBJECTS,
  FEATURE_COUNT,
  MODULES,
} from "@/content/product";
import { useSiteConfig } from "@/features/site-cms/api";
import type { SiteConfig } from "@/features/site-cms/types";
import { usePageMeta } from "@/lib/usePageMeta";

const YEARS = [
  {
    n: "01",
    label: "First year",
    title: "Settle in and build basics",
    text: "Common subjects, bridge course, labs, attendance, spoken English and coding from zero.",
  },
  {
    n: "02",
    label: "Second year",
    title: "Core subjects and skills",
    text: "Branch subjects, simulation software, first projects, GitHub and certifications.",
  },
  {
    n: "03",
    label: "Third year",
    title: "Specialise",
    text: "Learning paths, internships, GATE start and a resume that grows with you.",
  },
  {
    n: "04",
    label: "Fourth year",
    title: "Launch",
    text: "Final-year project tools, placement drives, AI mock interviews and higher studies.",
  },
];

const COACH_DEMO = [
  { text: "Finish Maths-I Unit 3: Differential calculus", tag: "Syllabus" },
  { text: "Solve 2018-2023 PYQs for Unit 2", tag: "Exam" },
  { text: "Submit BEE lab record by Friday", tag: "Deadline" },
  { text: "Attend the next 2 Physics classes (71%)", tag: "Attendance" },
  { text: "15 minutes of spoken English practice", tag: "Skill" },
];

function Hero({ hero }: { hero: SiteConfig["hero"] }) {
  return (
    <section id="top" className="relative bg-hero">
      <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-12 px-6 pt-14 pb-16 lg:flex-row lg:pt-12 lg:pb-16">
        <div className="min-w-0 flex-1 animate-rise">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-[7px] text-[13px] font-semibold text-ambt">
            <span className="size-2 animate-pulse-soft rounded-full bg-amb" />
            {hero.eyebrow}
          </span>
          <h1 className="mt-5.5 mb-4.5 font-display text-[40px] leading-[1.06] font-extrabold tracking-[-0.035em] sm:text-5xl lg:text-[62px] lg:leading-[1.04]">
            {hero.headlineLead} <span className="text-pri">{hero.headlineHighlight}</span>{" "}
            {hero.headlineMiddle} <span className="text-amb">{hero.headlineAmber}</span>
          </h1>
          <p className="mb-7.5 max-w-[560px] text-[19px] leading-[1.6] text-mute">
            {hero.subtitle}
          </p>
          <div className="flex flex-wrap gap-3.5">
            <Link to={hero.primaryCta.to} className={buttonStyles("primary", "lg")}>
              {hero.primaryCta.label} <Icon name="arrow" size={18} strokeWidth={2.2} />
            </Link>
            <a
              href={hero.secondaryCta.to.replace(/^\/#/, "#")}
              className={buttonStyles("outline", "lg")}
            >
              {hero.secondaryCta.label}
            </a>
          </div>
          <ul className="mt-8.5 flex flex-wrap gap-x-5.5 gap-y-2 text-sm font-medium text-mute">
            {["Offline desktop AI", `${BRANCH_COUNT} branches`, "English · বাংলা · हिन्दी"].map(
              (t) => (
                <li key={t} className="flex items-center gap-2">
                  <Icon name="check" size={18} strokeWidth={2} className="text-pri" />
                  {t}
                </li>
              ),
            )}
          </ul>
          {hero.launchNote && <p className="mt-5 text-[13px] text-mute">{hero.launchNote}</p>}
        </div>

        <div className="w-full min-w-0 flex-1">
          <FeatureOrbit />
        </div>
      </div>
    </section>
  );
}

function Features({ features }: { features: SiteConfig["features"] }) {
  return (
    <section id="features" className="mx-auto max-w-[1240px] px-6 py-24">
      <div className="max-w-[720px]">
        <div className={eyebrow}>{features.eyebrow}</div>
        <h2 className={`${h2} mt-3 mb-3.5`}>{features.title}</h2>
        <p className="text-lg leading-[1.6] text-mute">{features.subtitle}</p>
      </div>
      <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(270px,1fr))] gap-5">
        {features.items.map((f) => (
          <div key={f.title} className={`${lift} rounded-[20px] border border-line bg-card p-6.5`}>
            <div className="flex size-[52px] items-center justify-center rounded-[14px] bg-soft text-pri">
              <Icon name={f.icon} size={26} />
            </div>
            <h3 className="mt-4.5 mb-2 font-display text-[19px] font-semibold tracking-tight">
              {f.title}
            </h3>
            <p className="text-[15px] leading-[1.55] text-mute">{f.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function CoachSection() {
  const { done, flip, doneCount } = useChecklist(COACH_DEMO.length, [0, 1]);
  const points = [
    "Knows your university's syllabus and exam pattern",
    "Warns you before attendance drops below 75%",
    "Switches to exam mode as the semester ends",
  ];
  return (
    <section className="bg-bg2">
      <div className="mx-auto flex max-w-[1240px] flex-col items-center gap-14 px-6 py-24 lg:flex-row">
        <div className="min-w-0 flex-1">
          <div className={eyebrow}>The signature feature</div>
          <h2 className={`${h2} mt-3 mb-4`}>
            A weekly coach that tells you <span className="text-pri">exactly</span> what to do
          </h2>
          <p className="mb-6 text-lg leading-[1.6] text-mute">
            Every Monday, EngiMate reads your syllabus progress, exam dates, deadlines and
            attendance, and gives you five clear actions for the week.
          </p>
          <ul className="flex flex-col gap-3 text-base">
            {points.map((p, i) => (
              <li key={p} className="flex items-center gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-amb text-sm font-bold text-onamb">
                  {i + 1}
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="w-full min-w-0 flex-1 rounded-3xl border border-line bg-card p-7 shadow-glow-lg">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[13px] text-mute">Week of 1 December</div>
              <div className="font-display text-[22px] font-bold">Your 5 actions</div>
            </div>
            <span className="rounded-full bg-amb px-3 py-1.5 text-[13px] font-bold text-onamb">
              {doneCount} / 5 done
            </span>
          </div>
          <div className="mt-5">
            <CoachChecklist actions={COACH_DEMO} done={done} onFlip={flip} roomy />
          </div>
        </div>
      </div>
    </section>
  );
}

function Journey() {
  return (
    <section id="journey" className="mx-auto max-w-[1240px] px-6 py-24">
      <div className="mx-auto max-w-[720px] text-center">
        <div className={eyebrow}>From day one to the job offer</div>
        <h2 className={`${h2} mt-3`}>One guide for all four years</h2>
      </div>
      <div className="mt-13 grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-5">
        {YEARS.map((y) => (
          <div key={y.n} className={`${lift} rounded-[20px] border border-line bg-card p-6.5`}>
            <div className="font-display text-[44px] leading-none font-extrabold text-amb">
              {y.n}
            </div>
            <div className="mt-1.5 text-xs font-bold tracking-widest text-mute uppercase">
              {y.label}
            </div>
            <h3 className="mt-3.5 mb-2 font-display text-xl font-semibold">{y.title}</h3>
            <p className="text-[15px] leading-[1.55] text-mute">{y.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Spotlights({ spotlights }: { spotlights: SiteConfig["spotlights"] }) {
  return (
    <section className="mx-auto max-w-[1240px] px-6 pb-24">
      <div className="grid gap-6 lg:grid-cols-2">
        <div
          className={`${lift} relative overflow-hidden rounded-[28px] bg-deep p-8 text-white sm:p-10`}
        >
          <div
            className="absolute -top-20 -right-20 size-[260px] animate-orbit rounded-full border-2 border-dashed border-white/25"
            aria-hidden="true"
          >
            <span className="absolute top-5 left-[30px] size-4 rounded-full bg-[#ffb300]" />
          </div>
          <span className="text-[13px] font-bold tracking-[0.12em] text-[#ffc233] uppercase">
            {spotlights.aiEyebrow}
          </span>
          <h3 className="mt-3 mb-3.5 max-w-[420px] font-display text-[32px] leading-[1.15] font-semibold">
            {spotlights.aiTitle}
          </h3>
          <p className="mb-5.5 max-w-[460px] text-base leading-[1.6] text-[#e6d6f5]">
            {spotlights.aiText}
          </p>
          <Link to={spotlights.aiCta.to} className={buttonStyles("amber")}>
            {spotlights.aiCta.label}
          </Link>
        </div>
        <div className={`${lift} rounded-[28px] border border-line bg-card p-8 sm:p-10`}>
          <span className={eyebrow}>{spotlights.studioEyebrow}</span>
          <h3 className="mt-3 mb-3.5 font-display text-[32px] leading-[1.15] font-semibold">
            {spotlights.studioTitle}
          </h3>
          <p className="mb-5.5 text-base leading-[1.6] text-mute">{spotlights.studioText}</p>
          <div className="mb-5.5 flex flex-wrap gap-2.5">
            {spotlights.studioTags.map((t) => (
              <span
                key={t}
                className="rounded-[9px] bg-soft px-3 py-[7px] text-[13px] font-semibold text-pri"
              >
                {t}
              </span>
            ))}
          </div>
          <Link to={spotlights.studioCta.to} className={buttonStyles("primary")}>
            {spotlights.studioCta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}

function Stats() {
  const stats = [
    [String(FEATURE_COUNT), "features planned"],
    [String(MODULES.length), "modules, one app"],
    [String(BRANCH_COUNT), "engineering branches"],
    ["3", "languages"],
  ];
  return (
    <section aria-label="EngiMate in numbers" className="border-y border-line bg-card">
      <dl className={`${container} grid grid-cols-2 gap-6 py-8 text-center lg:grid-cols-4`}>
        {stats.map(([n, label]) => (
          <div key={label} className="flex flex-col-reverse">
            <dt className="text-sm font-medium text-mute">{label}</dt>
            <dd className="font-display text-4xl font-extrabold text-pri">{n}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function HowItWorks() {
  const steps: { icon: IconName; title: string; text: string }[] = [
    {
      icon: "users",
      title: "Create your account",
      text: "Sign up with your email and confirm it with a 6-digit code.",
    },
    {
      icon: "book",
      title: "Tell us what you study",
      text: "Pick your university, branch and semester. EngiMate loads your syllabus.",
    },
    {
      icon: "cal",
      title: "Follow your week",
      text: "Get clear actions for this week, from study units to deadlines and attendance.",
    },
  ];
  return (
    <section className={`${container} py-24`}>
      <Reveal className="mx-auto max-w-[720px] text-center">
        <div className={eyebrow}>How it works</div>
        <h2 className={`${h2} mt-3`}>Set up in two minutes</h2>
      </Reveal>
      <ol className="mt-12 grid gap-5 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title}>
            <Reveal delay={i * 110} className="h-full">
              <div
                className={`${lift} relative h-full rounded-[22px] border border-line bg-card p-7`}
              >
                <span
                  aria-hidden="true"
                  className="absolute top-4 right-6 font-display text-5xl font-extrabold text-soft"
                >
                  {i + 1}
                </span>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-btn text-white">
                  <Icon name={s.icon} size={24} />
                </span>
                <h3 className="mt-5 mb-2 font-display text-lg font-semibold">{s.title}</h3>
                <p className="text-[15px] leading-relaxed text-mute">{s.text}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Branches() {
  const [active, setActive] = useState(0);
  const family = BRANCH_FAMILIES[active]!;
  return (
    <section id="branches" className="bg-bg2">
      <div className={`${container} py-24`}>
        <Reveal className="max-w-[720px]">
          <div className={eyebrow}>Not only computer science</div>
          <h2 className={`${h2} mt-3 mb-3`}>Built for every department</h2>
          <p className={lead}>
            First year is almost the same for every branch, so one common core serves all{" "}
            {BRANCH_COUNT} of them. Branch packs add your subjects, labs, software and careers.
          </p>
        </Reveal>

        <div className="mt-10 flex flex-wrap gap-2" role="group" aria-label="Branch family">
          {BRANCH_FAMILIES.map((f, i) => (
            <button
              key={f.name}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              className={cn(
                "cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors",
                i === active
                  ? "border-transparent bg-btn text-white"
                  : "border-line bg-card text-mute hover:text-pri",
              )}
            >
              {f.name}
            </button>
          ))}
        </div>
        <ul key={family.name} className="mt-5 flex min-h-[52px] animate-pop flex-wrap gap-3">
          {family.branches.map((b) => (
            <li
              key={b}
              className="rounded-xl border border-line bg-card px-4 py-3 text-sm font-semibold"
            >
              {b}
            </li>
          ))}
        </ul>

        <Reveal className="mt-10 rounded-[22px] border border-line bg-card p-6">
          <h3 className="font-display text-lg font-semibold">The common first-year core</h3>
          <ul className="mt-4 flex flex-wrap gap-2.5">
            {COMMON_SUBJECTS.map((s) => (
              <li
                key={s}
                className="rounded-[9px] bg-soft px-3 py-1.5 text-[13px] font-semibold text-pri"
              >
                {s}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

function ModuleExplorer() {
  const [active, setActive] = useState(0);
  const mod = MODULES[active]!;
  return (
    <section id="modules" className={`${container} pb-24`}>
      <Reveal className="max-w-[720px]">
        <div className={eyebrow}>The full picture</div>
        <h2 className={`${h2} mt-3 mb-3`}>
          {FEATURE_COUNT} features in {MODULES.length} modules
        </h2>
        <p className={lead}>Pick a module to see what is inside. Features roll out in phases.</p>
      </Reveal>
      <div className="mt-10 grid gap-5 lg:grid-cols-[320px_1fr]">
        <div
          className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0"
          role="group"
          aria-label="Modules"
        >
          {MODULES.map((m, i) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              className={cn(
                "flex shrink-0 cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-colors",
                i === active
                  ? "border-pri bg-soft text-pri"
                  : "border-line bg-card text-mute hover:text-pri",
              )}
            >
              <Icon name={m.icon} size={18} />
              <span className="whitespace-nowrap">{m.name}</span>
              <span className="ml-auto rounded-md bg-bg2 px-1.5 text-xs">{m.features.length}</span>
            </button>
          ))}
        </div>
        <div
          key={mod.id}
          aria-live="polite"
          className="animate-pop self-start rounded-[28px] border border-line bg-card p-7 sm:p-9 lg:self-stretch"
        >
          <span className="flex size-14 items-center justify-center rounded-2xl bg-soft text-pri">
            <Icon name={mod.icon} size={28} />
          </span>
          <h3 className="mt-5 font-display text-2xl font-bold">{mod.name}</h3>
          <p className="mt-2 max-w-xl text-mute">{mod.summary}</p>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {mod.features.map((f) => (
              <li key={f} className="flex items-start gap-2.5 text-[15px] font-medium">
                <Icon
                  name="check"
                  size={18}
                  strokeWidth={2.4}
                  className="mt-0.5 shrink-0 text-pri"
                />
                {f}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Audience() {
  const people: { icon: IconName; who: string; text: string }[] = [
    {
      icon: "home",
      who: "First-year students",
      text: "A guide, not just content: branch, exams, labs and career explained from week one.",
    },
    {
      icon: "users",
      who: "Seniors",
      text: "Academic, project and career tools, plus mentoring juniors and sharing notes.",
    },
    {
      icon: "gear",
      who: "Colleges and T&P cells",
      text: "Institution licences, student accounts, notices and placement drives.",
    },
  ];
  return (
    <section className={`${container} pb-24`}>
      <Reveal>
        <div className={eyebrow}>Who it is for</div>
        <h2 className={`${h2} mt-3`}>For students, seniors and colleges</h2>
      </Reveal>
      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {people.map((p, i) => (
          <Reveal key={p.who} delay={i * 80} className="h-full">
            <div className={`${lift} h-full rounded-[20px] border border-line bg-card p-6`}>
              <span className="flex size-11 items-center justify-center rounded-xl bg-soft text-pri">
                <Icon name={p.icon} size={22} />
              </span>
              <h3 className="mt-4 mb-2 font-display text-[17px] font-semibold">{p.who}</h3>
              <p className="text-sm leading-relaxed text-mute">{p.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Trust() {
  const items: { icon: IconName; title: string; text: string }[] = [
    {
      icon: "gear",
      title: "Your data, your control",
      text: "Designed for India's DPDP Act 2023: clear consent, data export and account deletion.",
    },
    {
      icon: "mic",
      title: "Audio and notes stay with you",
      text: "On the desktop app they stay on your device unless you choose to sync them.",
    },
    {
      icon: "pen",
      title: "Honest academic help",
      text: "The writing studio guides, formats and reviews. It does not write your submission.",
    },
  ];
  return (
    <section className="border-t border-line bg-bg2">
      <div className={`${container} grid gap-8 py-16 md:grid-cols-3`}>
        {items.map((it, i) => (
          <Reveal key={it.title} delay={i * 90} className="flex gap-4">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-card text-pri">
              <Icon name={it.icon} size={22} />
            </span>
            <div>
              <h3 className="font-display text-[17px] font-semibold">{it.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-mute">{it.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

export default function Landing() {
  const site = useSiteConfig();
  const base = site.seo.canonicalBaseUrl.replace(/\/$/, "");
  usePageMeta(site.seo.title, site.seo.description, {
    keywords: site.seo.keywords,
    ogTitle: site.seo.ogTitle,
    ogDescription: site.seo.ogDescription,
    ogImage: site.seo.ogImage,
    canonical: base ? `${base}/` : undefined,
    robots: site.seo.robots,
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "SoftwareApplication",
        name: "EngiMate",
        applicationCategory: "EducationalApplication",
        operatingSystem: "Web, Windows, macOS, Linux",
        description: site.seo.description,
        offers: {
          "@type": "Offer",
          price: "0",
          priceCurrency: "INR",
        },
      },
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: site.faqs.map((f) => ({
          "@type": "Question",
          name: f.q,
          acceptedAnswer: { "@type": "Answer", text: f.a },
        })),
      },
    ],
  });

  return (
    <SiteLayout>
      {site.announcement.enabled && site.announcement.text && (
        <div className="border-b border-line bg-deep px-4 py-2.5 text-center text-xs font-medium text-white sm:text-sm">
          <span>{site.announcement.text}</span>
          {site.announcement.ctaLabel && (
            <Link
              to={site.announcement.ctaTo}
              className="ml-2.5 inline-flex items-center gap-1 rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold text-onamb no-underline hover:brightness-105"
            >
              {site.announcement.ctaLabel}
            </Link>
          )}
        </div>
      )}
      <Hero hero={site.hero} />
      <Stats />
      {site.showcase.enabled && <ShowcaseMedia showcase={site.showcase} />}
      <HowItWorks />
      <Branches />
      <Features features={site.features} />
      <ModuleExplorer />
      {site.demo.enabled && <InteractiveDemo demo={site.demo} />}
      <CoachSection />
      <Journey />
      <Spotlights spotlights={site.spotlights} />
      <Audience />
      <Colleges />
      <Trust />
      <Pricing pricing={site.pricing} />
      <Faq faqs={site.faqs} />
      <FinalCta finalCta={site.finalCta} />
    </SiteLayout>
  );
}
