import { Link } from "react-router-dom";
import { CoachChecklist, useChecklist } from "@/components/brand/CoachChecklist";
import { Icon } from "@/components/brand/Icon";
import { Card, cn } from "@/components/ui";
import {
  ATTENDANCE,
  COACH_ACTIONS,
  DEADLINES,
  DOUBT_PROMPTS,
  SUBJECT_PROGRESS,
  TODAY,
} from "./sampleData";

const h2 = "font-display text-lg font-semibold";

export default function StudentDashboard() {
  const { done, flip, doneCount } = useChecklist(COACH_ACTIONS.length, [0, 1]);
  const pct = (doneCount / COACH_ACTIONS.length) * 100;
  const low = ATTENDANCE.filter((a) => a.p < 75).sort((a, b) => a.p - b.p)[0];

  return (
    <>
      <p className="mt-4 inline-flex rounded-full border border-line bg-soft px-3 py-1 text-xs font-semibold text-pri">
        Preview data - your real syllabus, attendance and plan appear as each feature launches
      </p>

      <div className="mt-5 grid animate-rise grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card lift className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold tracking-widest text-ambt uppercase">
                Weekly coach
              </div>
              <h2 className="mt-1 font-display text-[21px] font-semibold">
                Your 5 actions this week
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div
                className="h-2.5 w-[140px] overflow-hidden rounded-full bg-soft"
                role="progressbar"
                aria-valuenow={doneCount}
                aria-valuemin={0}
                aria-valuemax={5}
                aria-label="Weekly actions done"
              >
                <div
                  className="h-2.5 rounded-full bg-gradient-to-r from-[#6a1b9a] to-[#ffb300] transition-[width] duration-500"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="text-sm font-bold">{doneCount}/5</span>
            </div>
          </div>
          <div className="mt-4.5">
            <CoachChecklist actions={COACH_ACTIONS} done={done} onFlip={flip} />
          </div>
        </Card>

        <section className="flex flex-col items-center rounded-[22px] bg-deep p-6 text-center text-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_32px_var(--glow)]">
          <div className="self-start text-xs font-bold tracking-widest text-[#ffc233] uppercase">
            Exam mode
          </div>
          <div className="relative my-3.5 size-[170px]">
            <svg
              width="170"
              height="170"
              viewBox="0 0 170 170"
              role="img"
              aria-label="38 days left, 62 percent of semester done"
            >
              <circle
                cx="85"
                cy="85"
                r="72"
                fill="none"
                stroke="rgba(255,255,255,.15)"
                strokeWidth="14"
              />
              <circle
                cx="85"
                cy="85"
                r="72"
                fill="none"
                stroke="#ffb300"
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray="452"
                strokeDashoffset="172"
                transform="rotate(-90 85 85)"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-display text-[44px] leading-none font-extrabold">38</span>
              <span className="text-[13px] text-[#e6d6f5]">days to Sem 1</span>
            </div>
          </div>
          <div className="text-sm leading-normal text-[#e6d6f5]">
            7 units left across 5 subjects. Revision plan is ready.
          </div>
          <Link
            to="/student/exams"
            className="mt-3.5 rounded-xl bg-[#ffb300] px-[18px] py-[11px] text-sm font-bold text-onamb no-underline"
          >
            Open revision plan
          </Link>
        </section>

        <Card lift>
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h2 className={`${h2} whitespace-nowrap`}>Syllabus progress</h2>
            <span className="text-[13px] text-mute">MAKAUT 2024 regulation</span>
          </div>
          <div className="mt-4.5 flex flex-col gap-3.5">
            {SUBJECT_PROGRESS.map((s) => (
              <div key={s.name}>
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium">{s.name}</span>
                  <span className="font-bold">{s.p}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-soft">
                  <div
                    className="h-2 animate-grow rounded-full"
                    style={{ width: `${s.p}%`, background: s.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card lift>
          <h2 className={h2}>Attendance</h2>
          {low && (
            <div className="mt-3.5 flex items-center gap-2.5 rounded-xl bg-warnbg p-3 text-sm font-semibold text-warn">
              <Icon name="warn" size={18} strokeWidth={2} className="shrink-0" />
              {low.name} is at {low.p}%. Attend the next 2 classes.
            </div>
          )}
          <ul className="mt-3.5 flex flex-col">
            {ATTENDANCE.map((t) => (
              <li
                key={t.name}
                className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0"
              >
                <span>{t.name}</span>
                <span className={cn("font-bold", t.p < 75 && "text-warn")}>{t.p}%</span>
              </li>
            ))}
          </ul>
        </Card>

        <Card lift>
          <div className="flex items-center justify-between">
            <h2 className={h2}>Today</h2>
            <span className="text-[13px] font-bold text-ambt">12-day streak</span>
          </div>
          <ul className="mt-4 flex flex-col gap-2.5">
            {TODAY.map((c) => (
              <li key={c.time} className="flex items-center gap-3.5">
                <span className="w-[54px] text-[13px] font-semibold text-mute">{c.time}</span>
                <div className="flex-1 rounded-xl bg-bg2 px-3 py-2.5 text-sm">
                  <div className="font-semibold">{c.title}</div>
                  <div className="text-xs text-mute">{c.room}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card lift className="md:col-span-2">
          <div className="flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-soft text-pri">
              <Icon name="chat" strokeWidth={2} />
            </span>
            <h2 className={h2}>Ask a doubt</h2>
            <span className="ml-auto text-xs font-semibold text-mute">Local AI · preview</span>
          </div>
          <Link
            to="/student/ai"
            className="mt-4 flex items-center gap-3 rounded-2xl border border-line bg-bg2 px-4 py-3.5 text-[15px] text-mute no-underline"
          >
            Type a question about any topic in your syllabus...
            <span className="ml-auto flex size-9 items-center justify-center rounded-[10px] bg-btn text-white">
              <Icon name="arrow" size={16} strokeWidth={2.2} />
            </span>
          </Link>
          <div className="mt-3.5 flex flex-wrap gap-2.5">
            {DOUBT_PROMPTS.map((p) => (
              <Link
                key={p}
                to="/student/ai"
                state={{ prompt: p }}
                className="rounded-[10px] bg-soft px-3 py-2 text-[13px] font-semibold text-pri no-underline"
              >
                {p}
              </Link>
            ))}
          </div>
        </Card>

        <Card lift>
          <h2 className={h2}>Deadlines</h2>
          <ul className="mt-4 flex flex-col gap-3">
            {DEADLINES.map((d) => (
              <li key={d.title} className="flex items-center gap-3">
                <span
                  className={cn(
                    "flex size-12 shrink-0 flex-col items-center justify-center rounded-xl font-display text-[17px] leading-none font-bold",
                    d.hot ? "bg-amb text-onamb" : "bg-soft text-pri",
                  )}
                >
                  {d.day}
                  <span className="text-[10px] font-semibold">{d.mon}</span>
                </span>
                <div className="text-sm">
                  <div className="font-semibold">{d.title}</div>
                  <div className="text-xs text-mute">{d.sub}</div>
                </div>
              </li>
            ))}
          </ul>
          <Link
            to="/student/studio"
            className="mt-4 inline-block text-sm font-semibold text-pri no-underline hover:underline"
          >
            Open writing studio
          </Link>
        </Card>
      </div>
    </>
  );
}
