import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card, ProgressRing } from "@/components/ui";
import { tasksApi } from "@/features/assignments/api";
import { dashboardApi } from "@/features/dashboard/api";
import { plannerApi } from "@/features/planner/api";
import { useSaved } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";
import { weekPlan } from "./plan";

/** "What to do this week" (F-46). Ticks are kept in this browser. */
export default function CoachPage() {
  usePageMeta("This week - EngiMate", "What to do this week.");
  const tasks = useQuery({ queryKey: ["tasks"], queryFn: () => tasksApi.list() });
  const summary = useQuery({ queryKey: ["planner", "summary"], queryFn: plannerApi.summary });
  const progress = useQuery({ queryKey: ["progress"], queryFn: dashboardApi.progress });
  const [done, setDone] = useSaved<string[]>("em_coach_done", []);

  if (tasks.isError || summary.isError || progress.isError)
    return (
      <p role="alert" className="mt-6 text-sm font-semibold text-warn">
        Could not make your plan. Please refresh.
      </p>
    );
  if (!tasks.data || !summary.data || !progress.data)
    return <p className="mt-6 text-sm text-mute">Making your plan…</p>;

  const plan = weekPlan(tasks.data, summary.data.subjects, progress.data.subjects);
  const ticked = plan.filter((p) => done.includes(p.id)).length;

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-brand p-6 text-white">
        <div>
          <h2 className="font-display text-2xl font-bold">Your week</h2>
          <p className="mt-1 text-sm text-white/80">
            Made from your deadlines, attendance and syllabus.
          </p>
        </div>
        <div className="rounded-2xl bg-card p-3 text-ink">
          <ProgressRing percent={plan.length ? Math.round((ticked / plan.length) * 100) : null} />
        </div>
      </div>
      {plan.length === 0 && (
        <Card className="border-dashed text-center">
          <p className="text-sm text-mute">
            Nothing to suggest yet. Add assignments and your timetable first.
          </p>
        </Card>
      )}
      <ul className="space-y-3">
        {plan.map((p) => (
          <li key={p.id}>
            <Card className="flex items-center gap-4 p-4">
              <input
                type="checkbox"
                aria-label={p.title}
                className="size-5 shrink-0"
                checked={done.includes(p.id)}
                onChange={(e) =>
                  setDone(e.target.checked ? [...done, p.id] : done.filter((id) => id !== p.id))
                }
              />
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{p.title}</p>
                <p className="text-sm text-mute">{p.why}</p>
              </div>
              <Link to={p.to} className="shrink-0 text-sm font-semibold text-pri">
                Open
              </Link>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
