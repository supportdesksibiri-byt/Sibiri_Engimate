import { useState } from "react";
import { Link } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { buttonStyles, cn } from "@/components/ui";
import type { SiteConfig } from "@/features/site-cms/types";
import { Reveal } from "./Reveal";
import { container, eyebrow, h2, lead } from "./styles";

type DemoTab = "ai" | "attendance" | "exams";

const SAMPLE_DOUBTS = [
  {
    q: "Explain Kirchhoff's Current Law simply",
    tag: "BEE · Unit 1 · English",
    answer:
      "At any electrical junction (node), total current entering equals total current leaving: ∑ I_in = ∑ I_out. Because charge cannot pile up at a node, whatever flows in must flow out.",
    formula: "I₁ + I₂ = I₃ + I₄",
  },
  {
    q: "বাংলায় বোঝাও: pointers in C",
    tag: "PPS · Unit 3 · বাংলা",
    answer:
      "Pointer হলো এমন একটি variable যা অন্য একটি variable-এর memory address ধরে রাখে। `int *p = &x;` লিখলে `p`-তে `x`-এর ঠিকানা থাকে এবং `*p` দিয়ে সেই মান পড়া যায়।",
    formula: "int x = 10; int *p = &x;",
  },
  {
    q: "State Rolle's theorem for Sem 1",
    tag: "Maths-I · Unit 3 · English",
    answer:
      "If f(x) is continuous on [a, b], differentiable on (a, b), and f(a) = f(b), then there exists at least one point c ∈ (a, b) such that f'(c) = 0 (a horizontal tangent).",
    formula: "f'(c) = 0 for some c ∈ (a, b)",
  },
] as const;

const SAMPLE_PYQS: Record<
  string,
  { subject: string; question: string; marks: number; years: string }[]
> = {
  CSE: [
    {
      subject: "Programming for Problem Solving",
      question: "Differentiate between call by value and call by reference in C with examples.",
      marks: 5,
      years: "2019, 2021, 2023",
    },
    {
      subject: "Mathematics-I",
      question: "Find the rank of a 3×3 matrix using echelon form and check consistency.",
      marks: 5,
      years: "2020, 2022, 2024",
    },
  ],
  ECE: [
    {
      subject: "Basic Electrical Engineering",
      question: "State and prove Thevenin's theorem with a DC circuit numerical.",
      marks: 5,
      years: "2018, 2021, 2023",
    },
    {
      subject: "Engineering Physics",
      question: "Derive the condition for constructive interference in thin films.",
      marks: 5,
      years: "2019, 2022, 2024",
    },
  ],
  ME: [
    {
      subject: "Engineering Mechanics",
      question: "State Lami's theorem and solve equilibrium of three concurrent coplanar forces.",
      marks: 5,
      years: "2019, 2021, 2024",
    },
    {
      subject: "Engineering Chemistry",
      question: "Explain electrochemical corrosion and sacrificial anodic protection.",
      marks: 5,
      years: "2020, 2023",
    },
  ],
};

export function InteractiveDemo({ demo }: { demo: SiteConfig["demo"] }) {
  const [tab, setTab] = useState<DemoTab>("ai");
  const [doubtIdx, setDoubtIdx] = useState(0);
  const [attended, setAttended] = useState(21);
  const [total, setTotal] = useState(29);
  const [branch, setBranch] = useState<keyof typeof SAMPLE_PYQS>("CSE");

  const doubt = SAMPLE_DOUBTS[doubtIdx]!;
  const pct = total > 0 ? Math.round((attended / total) * 100) : 0;
  const needed = pct >= 75 ? 0 : Math.ceil((0.75 * total - attended) / 0.25);
  const canSkip = pct <= 75 ? 0 : Math.floor((attended - 0.75 * total) / 0.75);

  return (
    <section id="demo" className="bg-bg2">
      <div className={`${container} py-24`}>
        <Reveal className="mx-auto max-w-[760px] text-center">
          <div className={eyebrow}>{demo.eyebrow}</div>
          <h2 className={`${h2} mt-3 mb-3`}>{demo.title}</h2>
          <p className={lead}>{demo.subtitle}</p>
          {demo.freeUseBadge && (
            <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-line bg-card px-3.5 py-1.5 text-xs font-bold text-pri">
              <span className="size-2 rounded-full bg-ok" />
              {demo.freeUseBadge}
            </span>
          )}
        </Reveal>

        <div className="mx-auto mt-10 max-w-[960px] rounded-[28px] border border-line bg-card p-5 shadow-glow-lg sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div
              role="tablist"
              aria-label="Interactive product demo"
              className="flex flex-wrap gap-2"
            >
              {(
                [
                  { id: "ai", label: "AI Doubt Solver", icon: "chat" },
                  { id: "attendance", label: "75% Attendance", icon: "cal" },
                  { id: "exams", label: "Exam PYQs", icon: "exam" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === item.id}
                  onClick={() => setTab(item.id)}
                  className={cn(
                    "flex cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition",
                    tab === item.id
                      ? "bg-brand text-white shadow-sm"
                      : "bg-bg2 text-mute hover:text-pri",
                  )}
                >
                  <Icon name={item.icon} size={16} />
                  {item.label}
                </button>
              ))}
            </div>
            <span className="rounded-full bg-soft px-3 py-1 text-xs font-bold text-pri">
              Live interactive preview
            </span>
          </div>

          <div className="mt-6">
            {tab === "ai" && (
              <div className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
                <div className="space-y-2.5">
                  <div className="text-xs font-bold tracking-wider text-mute uppercase">
                    Pick a student question
                  </div>
                  {SAMPLE_DOUBTS.map((item, idx) => (
                    <button
                      key={item.q}
                      type="button"
                      onClick={() => setDoubtIdx(idx)}
                      className={cn(
                        "block w-full cursor-pointer rounded-2xl border p-3.5 text-left transition",
                        idx === doubtIdx
                          ? "border-pri bg-soft/70"
                          : "border-line bg-bg/50 hover:border-pri/40",
                      )}
                    >
                      <div className="text-xs font-bold text-pri">{item.tag}</div>
                      <div className="mt-1 text-sm font-semibold text-ink">{item.q}</div>
                    </button>
                  ))}
                </div>
                <div className="flex flex-col justify-between rounded-2xl border border-line bg-bg2/60 p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-bold text-white">
                        EngiMate AI
                      </span>
                      <span className="text-xs font-medium text-mute">{doubt.tag}</span>
                    </div>
                    <h3 className="mt-3 font-display text-lg font-bold text-ink">{doubt.q}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-mute">{doubt.answer}</p>
                    <div className="mt-4 rounded-xl border border-line bg-card px-3.5 py-2.5 font-mono text-xs font-semibold text-pri">
                      {doubt.formula}
                    </div>
                  </div>
                  <div className="mt-4 border-t border-line pt-3 text-xs text-mute">
                    Works offline on desktop in English, বাংলা &amp; हिन्दी.
                  </div>
                </div>
              </div>
            )}

            {tab === "attendance" && (
              <div className="grid items-center gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <div className="text-sm text-mute">
                    Adjust your attended and total classes to see how EngiMate protects your 75%
                    eligibility before semester exams.
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-line bg-bg/60 p-4">
                      <div className="text-xs font-bold text-mute uppercase">Attended</div>
                      <div className="mt-2 flex items-center justify-between">
                        <button
                          type="button"
                          aria-label="Decrease attended"
                          onClick={() => setAttended((a) => Math.max(0, a - 1))}
                          className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-line bg-card font-bold"
                        >
                          -
                        </button>
                        <span className="font-display text-2xl font-extrabold tabular-nums">
                          {attended}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase attended"
                          onClick={() => setAttended((a) => Math.min(total, a + 1))}
                          className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-line bg-card font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                    <div className="rounded-2xl border border-line bg-bg/60 p-4">
                      <div className="text-xs font-bold text-mute uppercase">Total classes</div>
                      <div className="mt-2 flex items-center justify-between">
                        <button
                          type="button"
                          aria-label="Decrease total"
                          onClick={() =>
                            setTotal((n) => {
                              const next = Math.max(1, n - 1);
                              setAttended((a) => Math.min(a, next));
                              return next;
                            })
                          }
                          className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-line bg-card font-bold"
                        >
                          -
                        </button>
                        <span className="font-display text-2xl font-extrabold tabular-nums">
                          {total}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase total"
                          onClick={() => setTotal((n) => n + 1)}
                          className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-line bg-card font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-line bg-bg2/60 p-5">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-bold tracking-wider text-mute uppercase">
                      Current attendance
                    </span>
                    <span
                      className={cn(
                        "font-display text-3xl font-extrabold tabular-nums",
                        pct >= 75 ? "text-ok" : "text-warn",
                      )}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-card">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-300",
                        pct >= 75 ? "bg-ok" : "bg-amb",
                      )}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-ink">
                    {pct >= 75
                      ? canSkip > 0
                        ? `Safe zone: you can miss up to ${canSkip} class${canSkip === 1 ? "" : "es"} and stay above 75%.`
                        : "Right on target (75%). Attend your next class to build a buffer."
                      : `Alert: attend the next ${needed} class${needed === 1 ? "" : "es"} in a row to reach 75%.`}
                  </p>
                </div>
              </div>
            )}

            {tab === "exams" && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  {(Object.keys(SAMPLE_PYQS) as (keyof typeof SAMPLE_PYQS)[]).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBranch(b)}
                      className={cn(
                        "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
                        branch === b
                          ? "border-transparent bg-btn text-white"
                          : "border-line bg-bg/60 text-mute hover:text-pri",
                      )}
                    >
                      {b}
                    </button>
                  ))}
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {SAMPLE_PYQS[branch]!.map((item) => (
                    <div
                      key={item.question}
                      className="rounded-2xl border border-line bg-bg2/50 p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-pri">{item.subject}</span>
                        <span className="rounded-full bg-amb px-2 py-0.5 font-bold text-onamb">
                          {item.marks} marks
                        </span>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-ink">{item.question}</p>
                      <p className="mt-2 text-xs text-mute">Asked in: {item.years}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <p className="text-sm text-mute">
              Ready for your own syllabus, previous-year papers, and offline desktop AI?
            </p>
            <Link to={demo.cta.to} className={buttonStyles("primary")}>
              {demo.cta.label} <Icon name="arrow" size={16} strokeWidth={2.2} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
