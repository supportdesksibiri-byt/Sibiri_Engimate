import { Link } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { buttonStyles } from "@/components/ui";
import { FAQS } from "@/content/product";
import { Reveal } from "./Reveal";
import { container, eyebrow, h2, lead } from "./styles";

const PLANS = [
  {
    name: "Free",
    price: "₹0",
    unit: "",
    items: [
      "Syllabus and progress",
      "Previous-year papers and CGPA calculator",
      "Attendance and planner",
      "Limited AI questions",
    ],
    cta: { to: "/register", label: "Start free" },
    popular: false,
  },
  {
    name: "Student Pro",
    price: "Price TBA",
    unit: "/ year",
    items: [
      "Everything in Free",
      "Offline desktop AI",
      "Voice notes and spoken English",
      "Full writing studio",
      "7-day desktop trial",
    ],
    cta: { to: "/register", label: "Join free first" },
    popular: true,
  },
  {
    name: "College",
    price: "Price TBA",
    unit: "/ seat",
    items: ["Pro for every student", "Admin and T&P tools", "Onboarding support"],
    cta: { to: "/contact", label: "Talk to us" },
    popular: false,
  },
];

export function Pricing({ heading = true }: { heading?: boolean }) {
  return (
    <section id="pricing" className={`${container} py-24`}>
      {heading && (
        <Reveal className="text-center">
          <h2 className={`${h2} mb-3`}>Simple plans</h2>
          <p className={lead}>Start free. Upgrade when you need offline AI and the full studio.</p>
        </Reveal>
      )}
      <div className="mt-12 grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] items-stretch gap-6">
        {PLANS.map((p, i) => (
          <Reveal key={p.name} delay={i * 90} className="h-full">
            <div
              className={`relative flex h-full flex-col rounded-3xl p-8 ${p.popular ? "bg-btn text-white shadow-glow-lg" : "border border-line bg-card"}`}
            >
              {p.popular && (
                <span className="absolute top-5 right-5 rounded-full bg-[#ffb300] px-2.5 py-[5px] text-xs font-bold text-onamb">
                  Most popular
                </span>
              )}
              <h3 className="font-display text-xl font-bold">{p.name}</h3>
              <div className="my-3 font-display text-[40px] font-extrabold">
                {p.price}
                {p.unit && <span className="text-base font-medium opacity-75"> {p.unit}</span>}
              </div>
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
        ))}
      </div>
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

export function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-[860px] px-6 py-24">
      <Reveal className="text-center">
        <div className={eyebrow}>Good to know</div>
        <h2 className={`${h2} mt-3`}>Questions students ask</h2>
      </Reveal>
      <div className="mt-10 space-y-3">
        {FAQS.map((f) => (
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

export function FinalCta() {
  return (
    <section className={`${container} pb-20`}>
      <div className="relative flex flex-col items-start gap-8 overflow-hidden rounded-[32px] bg-night p-8 sm:p-14 lg:flex-row lg:items-center">
        <div
          className="absolute -top-[120px] right-[60px] size-[380px] animate-orbit-rev rounded-full border-2 border-dashed border-[#ffb300]/35"
          aria-hidden="true"
        />
        <div className="relative min-w-0 flex-1">
          <h2 className="mb-3 font-display text-[32px] leading-[1.12] font-bold tracking-[-0.03em] text-white sm:text-[40px]">
            Start first year with a plan, not panic.
          </h2>
          <p className="text-lg text-[#d9c6ee]">Free for students. Set up in two minutes.</p>
        </div>
        <Link
          to="/register"
          className="relative rounded-[14px] bg-[#ffb300] px-7.5 py-4.5 text-[17px] font-bold text-onamb no-underline transition hover:-translate-y-0.5"
        >
          Create my free account
        </Link>
      </div>
    </section>
  );
}
