import { useState } from "react";
import { Link } from "react-router-dom";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { cn } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";

type Slide = { kicker: string; title: string; body: string; notes: string };

const SLIDES: Slide[] = [
  {
    kicker: "Title",
    title: "Solar-powered smart irrigation for small farms",
    body: "Seminar · Basic Electrical Engineering\nDecember 2026",
    notes: "Introduce yourself and say why irrigation matters to farmers in West Bengal.",
  },
  {
    kicker: "Problem",
    title: "Farms waste water and diesel",
    body: "Pumps run on fixed timers\nSoil moisture is not measured\nDiesel costs keep rising",
    notes: "Keep this short: three problems, one line each.",
  },
  {
    kicker: "Working",
    title: "How the system works",
    body: "Soil sensor reads moisture\nController switches the pump\nSolar panel charges the battery",
    notes: "Walk through the flow from sensor to pump.",
  },
  {
    kicker: "Components",
    title: "Components and cost",
    body: "Solar panel, battery, Arduino, soil sensor, relay, DC pump\nCost: [YOUR ESTIMATE]",
    notes: "Show the parts list from your lab notebook.",
  },
  {
    kicker: "Results",
    title: "What we observed",
    body: "[YOUR READINGS]\nCompare with timer-based watering",
    notes: "Only use readings you actually measured.",
  },
  {
    kicker: "Conclusion",
    title: "Conclusion and future work",
    body: "Lower running cost\nAdd a mobile alert\nTest on a real field",
    notes: "End with one clear takeaway, then take questions.",
  },
];

const THEMES = [
  { name: "EngiMate Violet", bg: "#2a0f4a", fg: "#ffffff", accent: "#ffb300" },
  { name: "Clean White", bg: "#ffffff", fg: "#1b1030", accent: "#6a1b9a" },
  { name: "Midnight", bg: "#101828", fg: "#f2f4f7", accent: "#5cc8ff" },
  { name: "Campus Amber", bg: "#fff6e0", fg: "#2a1747", accent: "#c25e00" },
];

const label = "text-xs font-bold tracking-wider text-mute uppercase";

/** Writing studio (F-47..F-53). Preview: slide editing/export arrive with the writing module. The studio structures and checks - it never writes the submission. */
export default function WritingStudioPage() {
  const { user } = useAuth();
  const [slide, setSlide] = useState(0);
  const [themeIdx, setThemeIdx] = useState(0);
  const cur = SLIDES[slide]!;
  const t = THEMES[themeIdx]!;

  return (
    <div className="flex min-h-screen flex-col bg-bg text-ink">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-card px-4 py-3 sm:px-6">
        <Logo to="/student" size="sm" />
        <span className="text-line">/</span>
        <span className="font-display text-[17px] font-semibold">Writing studio</span>
        <div
          role="tablist"
          aria-label="Document type"
          className="ml-2 flex rounded-xl border border-line bg-bg2 p-[3px]"
        >
          {["Assignment", "Report", "PPT"].map((d) => (
            <span
              key={d}
              role="tab"
              aria-selected={d === "PPT"}
              className={cn(
                "px-3 py-[7px] text-[13px]",
                d === "PPT"
                  ? "rounded-[9px] bg-btn font-bold text-white"
                  : "font-semibold text-mute",
              )}
            >
              {d}
            </span>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2.5">
          <ThemeToggle />
          <button
            type="button"
            disabled
            title="Export arrives with the writing module"
            className="cursor-not-allowed rounded-xl border border-line bg-card px-4 py-2.5 text-sm font-semibold opacity-60"
          >
            Export PDF
          </button>
          <button
            type="button"
            disabled
            title="Export arrives with the writing module"
            className="cursor-not-allowed rounded-xl bg-amb px-[18px] py-2.5 text-sm font-bold text-onamb opacity-60"
          >
            Export .pptx
          </button>
        </div>
      </header>

      <div className="flex flex-1 flex-col lg:flex-row">
        <aside className="border-b border-line bg-card p-[18px] lg:w-[300px] lg:shrink-0 lg:border-r lg:border-b-0">
          <div className={label}>Outline · {SLIDES.length} slides</div>
          <ol className="mt-3 flex flex-col gap-1.5">
            {SLIDES.map((s, i) => (
              <li key={s.title}>
                <button
                  type="button"
                  onClick={() => setSlide(i)}
                  aria-current={i === slide}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-xl border p-2.5 text-left hover:bg-soft",
                    i === slide ? "border-pri bg-soft" : "border-transparent",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-lg font-display text-[13px] font-bold",
                      i === slide ? "bg-btn text-white" : "bg-bg2 text-mute",
                    )}
                  >
                    {i + 1}
                  </span>
                  <span className="text-sm leading-snug font-semibold">{s.title}</span>
                </button>
              </li>
            ))}
          </ol>
          <button
            type="button"
            disabled
            className="mt-3 w-full cursor-not-allowed rounded-xl border border-dashed border-line p-[11px] text-sm font-semibold text-pri opacity-60"
          >
            + Add slide
          </button>
          <Link
            to="/student"
            className="mt-5 block text-sm font-semibold text-pri no-underline hover:underline"
          >
            ← Back to dashboard
          </Link>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col items-center gap-4.5 bg-bg p-4 sm:p-7">
          <div className="text-center text-[13px] text-mute">
            Seminar · <strong className="text-ink">Solar-powered smart irrigation</strong> · Your
            words, your college&apos;s format
          </div>
          <div
            key={`${slide}-${themeIdx}`}
            className="relative flex aspect-video w-full max-w-[760px] animate-pop flex-col justify-center overflow-hidden rounded-[18px] p-[6%_7%] shadow-glow-lg"
            style={{ background: t.bg, color: t.fg }}
          >
            <span
              className="absolute top-0 right-0 h-full w-1/3 rounded-bl-[60%] opacity-[0.14]"
              style={{ background: t.accent }}
            />
            <span
              className="absolute right-[7%] bottom-[7%] size-[54px] rounded-full"
              style={{ background: t.accent }}
            />
            <div
              className="text-[11px] font-bold tracking-[0.14em] uppercase sm:text-[13px]"
              style={{ color: t.accent }}
            >
              Slide {slide + 1} · {cur.kicker}
            </div>
            <div className="my-3 max-w-[80%] font-display text-xl leading-[1.15] font-extrabold tracking-tight sm:my-3.5 sm:text-[34px]">
              {cur.title}
            </div>
            <div className="max-w-[72%] text-xs leading-[1.7] whitespace-pre-line opacity-90 sm:text-[17px]">
              {cur.body}
            </div>
            <div className="absolute bottom-[6%] left-[7%] text-[10px] opacity-70 sm:text-xs">
              {user?.name} · [COLLEGE NAME]
            </div>
          </div>
          <div className="w-full max-w-[760px] rounded-2xl border border-line bg-card px-[18px] py-4">
            <div className={label}>Speaker notes</div>
            <div className="mt-1.5 text-sm leading-[1.6]">{cur.notes}</div>
          </div>
        </main>

        <aside className="flex flex-col gap-5.5 border-t border-line bg-card p-[18px] lg:w-[320px] lg:shrink-0 lg:border-t-0 lg:border-l">
          <div>
            <div className={label}>Theme</div>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {THEMES.map((th, i) => (
                <button
                  key={th.name}
                  type="button"
                  onClick={() => setThemeIdx(i)}
                  aria-label={`${th.name} theme`}
                  aria-pressed={i === themeIdx}
                  className={cn(
                    "cursor-pointer overflow-hidden rounded-xl border-2 bg-card p-0 text-left",
                    i === themeIdx ? "border-amb" : "border-line",
                  )}
                >
                  <span className="relative block h-[52px]" style={{ background: th.bg }}>
                    <span
                      className="absolute right-2 bottom-2 size-4 rounded-full"
                      style={{ background: th.accent }}
                    />
                  </span>
                  <span className="block px-[9px] py-[7px] text-xs font-semibold">{th.name}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className={label}>AI suggestions</div>
            <div className="mt-3 flex flex-col gap-2.5 text-sm leading-normal">
              {[
                [
                  "Order:",
                  'put "Working" before "Components" so the audience sees the idea first.',
                ],
                ["Slide 3:", "add a block diagram of sensor, controller and pump."],
                ["References:", "2 sources need IEEE format."],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-soft p-3">
                  <strong className="text-pri">{k}</strong> {v}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[14px] border border-line p-3.5 text-[13px] leading-normal text-mute lg:mt-auto">
            EngiMate suggests structure and checks your writing. The content is yours.
          </div>
        </aside>
      </div>
    </div>
  );
}
