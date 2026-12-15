import type { ReactNode } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, cn, ProgressRing } from "@/components/ui";
import { plannerApi, type Standing, type Status, type Summary, type Today } from "./api";

const CHOICES: { status: Status; label: string; on: string }[] = [
  { status: "present", label: "Present", on: "border-ok bg-ok text-bg" },
  { status: "absent", label: "Absent", on: "border-warn bg-warn text-bg" },
  { status: "cancelled", label: "No class", on: "border-pri bg-soft text-pri" },
];

export function TodayCard({
  today,
  empty = "No classes today. Add your week below and they will show up here.",
}: {
  today: Today;
  /** What to say on a day with no classes. */
  empty?: ReactNode;
}) {
  const queryClient = useQueryClient();
  const mark = useMutation({
    mutationFn: plannerApi.mark,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["planner", "today"] }),
        queryClient.invalidateQueries({ queryKey: ["planner", "summary"] }),
        queryClient.invalidateQueries({ queryKey: ["planner", "records"] }),
      ]),
  });

  return (
    <Card>
      <CardHeader icon="cal" title="Today's classes" />
      {today.classes.length === 0 ? (
        <p className="mt-2 text-sm text-mute">{empty}</p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {today.classes.map((c) => (
            <li
              key={`${c.start}-${c.subject}`}
              className="flex flex-wrap items-center gap-3 rounded-2xl border border-line p-3"
            >
              <div className="flex w-16 shrink-0 flex-col items-center rounded-xl bg-soft py-1.5 text-pri">
                <span className="font-display text-sm font-bold">{c.start}</span>
                <span className="text-xs">{c.end}</span>
              </div>
              <div className="min-w-[120px] flex-1">
                <div className="font-semibold break-words">{c.subject}</div>
                {c.room && <div className="text-sm text-mute">{c.room}</div>}
              </div>
              <div role="group" aria-label={`Attendance for ${c.subject}`} className="flex gap-1.5">
                {CHOICES.map((choice) => (
                  <button
                    key={choice.status}
                    type="button"
                    aria-pressed={c.status === choice.status}
                    disabled={mark.isPending}
                    onClick={() =>
                      mark.mutate({
                        date: today.date,
                        subject: c.subject,
                        start: c.start,
                        status: choice.status,
                      })
                    }
                    className={cn(
                      "cursor-pointer rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors disabled:opacity-60",
                      c.status === choice.status
                        ? choice.on
                        : "border-line text-mute hover:bg-soft",
                    )}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      {mark.isError && (
        <p role="alert" className="mt-2 text-sm font-medium text-warn">
          Could not save. {mark.error.message}
        </p>
      )}
    </Card>
  );
}

const plural = (n: number) => `${n} class${n === 1 ? "" : "es"}`;

export function advice(s: Standing) {
  if (!s.held) return "No classes marked yet";
  if (s.below)
    return s.mustAttend === null
      ? `Below ${s.required}%`
      : `Attend the next ${plural(s.mustAttend)} to reach ${s.required}%`;
  return s.canMiss ? `You can miss ${plural(s.canMiss)}` : "Do not miss the next class";
}

function Row({ name, standing }: { name: string; standing: Standing }) {
  return (
    <li className="flex items-center gap-3 py-3">
      <ProgressRing
        percent={standing.percent}
        size={60}
        color={standing.below ? "stroke-warn" : "stroke-ok"}
        className={cn(standing.below && "text-warn")}
      />
      <div className="min-w-0 flex-1">
        <div className="font-semibold break-words">{name}</div>
        <div className={cn("text-sm", standing.below ? "font-medium text-warn" : "text-mute")}>
          {advice(standing)}
        </div>
        <div className="text-xs text-mute">
          {standing.present} of {standing.held} attended
        </div>
      </div>
    </li>
  );
}

export function SummaryCard({ summary }: { summary: Summary }) {
  return (
    <Card>
      <CardHeader icon="chart" title="Attendance" />
      {summary.subjects.length === 0 ? (
        <p className="mt-2 text-sm text-mute">
          Mark a class as present or absent and your percentage appears here.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          <Row name="Overall" standing={summary.overall} />
          {summary.subjects.map((s) => (
            <Row key={s.subject} name={s.subject} standing={s} />
          ))}
        </ul>
      )}
    </Card>
  );
}
