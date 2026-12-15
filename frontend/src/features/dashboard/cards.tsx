import type { ReactNode } from "react";
import { useMutation, useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { Card, CardHeader, cn } from "@/components/ui";
import type { IconName } from "@/components/brand/Icon";
import { tasksApi, type Task } from "@/features/assignments/api";
import { DateBadge } from "@/features/assignments/DateBadge";
import { dueLabel } from "@/features/assignments/dueLabel";
import { plannerApi } from "@/features/planner/api";
import { advice, TodayCard } from "@/features/planner/AttendanceCards";
import { dashboardApi } from "./api";

const more = "mt-4 inline-block text-sm font-semibold text-pri no-underline hover:underline";
const inline = "font-semibold text-pri";

/** A card that shows its own loading and error state, so one failed call does not blank the page. */
function Panel<T>({
  icon,
  title,
  query,
  className,
  children,
}: {
  icon: IconName;
  title: string;
  query: UseQueryResult<T>;
  className?: string;
  children: (data: T) => ReactNode;
}) {
  return (
    <Card className={className}>
      <CardHeader icon={icon} title={title} />
      {query.data !== undefined ? (
        children(query.data)
      ) : query.isError ? (
        <p role="alert" className="mt-2 text-sm font-medium text-warn">
          Could not load this.{" "}
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="cursor-pointer font-semibold underline"
          >
            Try again
          </button>
        </p>
      ) : (
        <p className="mt-2 text-sm text-mute">Loading…</p>
      )}
    </Card>
  );
}

export function TodayPanel() {
  const today = useQuery({ queryKey: ["planner", "today"], queryFn: plannerApi.today });
  if (!today.data)
    return (
      <Panel icon="cal" title="Today's classes" query={today} className="md:col-span-2">
        {() => null}
      </Panel>
    );
  return (
    <div className="md:col-span-2 [&>*]:h-full">
      <TodayCard
        today={today.data}
        empty={
          <>
            No classes today.{" "}
            <Link to="/student/planner" className={inline}>
              Set up your timetable
            </Link>{" "}
            and your classes show up here.
          </>
        }
      />
    </div>
  );
}

export function AttendancePanel() {
  const summary = useQuery({ queryKey: ["planner", "summary"], queryFn: plannerApi.summary });
  return (
    <Panel icon="chart" title="Attendance" query={summary}>
      {({ overall, subjects }) => {
        if (subjects.length === 0)
          return (
            <p className="mt-2 text-sm text-mute">
              Mark a class as present or absent and your percentage appears here.
            </p>
          );
        const low = subjects
          .filter((s) => s.below)
          .sort((a, b) => (a.percent ?? 0) - (b.percent ?? 0));
        return (
          <>
            <p className="mt-2 flex items-baseline gap-2">
              <span
                className={cn("font-display text-4xl font-extrabold", overall.below && "text-warn")}
              >
                {overall.percent === null ? "-" : `${overall.percent}%`}
              </span>
              <span className="text-sm text-mute">overall</span>
            </p>
            {low[0] && (
              <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-warnbg p-3 text-sm font-semibold text-warn">
                <Icon name="warn" size={18} strokeWidth={2} className="mt-0.5 shrink-0" />
                <span>
                  {low[0].subject}: {advice(low[0])}
                </span>
              </div>
            )}
            <ul className="mt-2">
              {subjects.map((s) => (
                <li
                  key={s.subject}
                  className="flex justify-between gap-3 border-b border-line py-2 text-sm last:border-0"
                >
                  <span>{s.subject}</span>
                  <span className={cn("font-bold", s.below && "text-warn")}>
                    {s.percent === null ? "-" : `${s.percent}%`}
                  </span>
                </li>
              ))}
            </ul>
            <Link to="/student/planner" className={more}>
              Open planner
            </Link>
          </>
        );
      }}
    </Panel>
  );
}

const SHOWN = 4;

function Deadline({ task }: { task: Task }) {
  const due = dueLabel(task.dueAt);
  return (
    <li className="flex items-center gap-3">
      <DateBadge iso={task.dueAt} tone={due.urgent ? "soon" : "later"} />
      <div className="min-w-0 text-sm">
        <div className="truncate font-semibold">{task.title}</div>
        <div className={cn("text-xs", due.urgent ? "font-semibold text-warn" : "text-mute")}>
          {task.subject ? `${task.subject} · ` : ""}
          {due.text}
        </div>
      </div>
    </li>
  );
}

export function DeadlinesPanel() {
  const tasks = useQuery({ queryKey: ["tasks"], queryFn: () => tasksApi.list() });
  return (
    <Panel icon="check" title="Deadlines" query={tasks}>
      {(all) => {
        const pending = all
          .filter((t) => t.status === "pending")
          .sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
        return (
          <>
            {pending.length === 0 ? (
              <p className="mt-2 text-sm text-mute">Nothing due. Add your next assignment.</p>
            ) : (
              <ul className="mt-4 flex flex-col gap-3">
                {pending.slice(0, SHOWN).map((t) => (
                  <Deadline key={t._id} task={t} />
                ))}
              </ul>
            )}
            <Link to="/student/assignments" className={more}>
              {pending.length > SHOWN ? `See all ${pending.length}` : "Open assignments"}
            </Link>
          </>
        );
      }}
    </Panel>
  );
}

export function ProgressPanel() {
  const progress = useQuery({ queryKey: ["progress"], queryFn: dashboardApi.progress });
  return (
    <Panel icon="book" title="Syllabus progress" query={progress} className="md:col-span-2">
      {({ syllabusMatched, subjects }) => {
        if (!syllabusMatched)
          return (
            <p className="mt-2 text-sm text-mute">
              Choose your branch and semester in{" "}
              <Link to="/student/settings" className={inline}>
                settings
              </Link>{" "}
              to see your subjects.
            </p>
          );
        if (subjects.length === 0)
          return (
            <p className="mt-2 text-sm text-mute">
              The syllabus for your branch and semester has not been added yet.
            </p>
          );
        return (
          <ul className="mt-4 flex flex-col gap-3.5">
            {subjects.map((s) => (
              <li key={s._id}>
                <div className="mb-1.5 flex justify-between gap-3 text-sm">
                  <Link to={`/student/syllabus?subject=${s._id}`} className="font-medium text-ink">
                    {s.name}
                  </Link>
                  <span className="font-bold">{s.percent}%</span>
                </div>
                <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-soft">
                  <div
                    className="h-2 animate-grow rounded-full bg-btn"
                    style={{ width: `${s.percent}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        );
      }}
    </Panel>
  );
}

/** The first-year to-do list. Hidden when there is nothing left to do. */
export function ChecklistPanel() {
  const queryClient = useQueryClient();
  const checklist = useQuery({ queryKey: ["checklist"], queryFn: dashboardApi.checklist });
  const tick = useMutation({
    mutationFn: dashboardApi.tick,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["checklist"] }),
  });
  const items = checklist.data ?? [];
  const done = items.filter((i) => i.done).length;
  if (done === items.length) return null;

  return (
    <Card className="md:col-span-2 xl:col-span-3">
      <CardHeader
        icon="rocket"
        tone="amber"
        title="Your first-year checklist"
        aside={
          <span className="font-bold">
            {done} of {items.length} done
          </span>
        }
      />
      <div aria-hidden="true" className="mt-3 h-2 overflow-hidden rounded-full bg-soft">
        <div
          className="h-2 rounded-full bg-gradient-to-r from-[#6a1b9a] to-[#ffb300] transition-[width] duration-500"
          style={{ width: `${(done / items.length) * 100}%` }}
        />
      </div>
      <ul className="mt-3 grid gap-x-6 md:grid-cols-2">
        {items.map((item) => (
          <li key={item._id}>
            <label className="flex cursor-pointer items-start gap-3 py-2 text-sm">
              <input
                type="checkbox"
                checked={item.done}
                disabled={tick.isPending}
                onChange={(e) => tick.mutate({ id: item._id, done: e.target.checked })}
                className="mt-0.5 size-4 shrink-0 accent-[var(--pri)]"
              />
              <span className={cn(item.done && "text-mute line-through")}>{item.title}</span>
            </label>
          </li>
        ))}
      </ul>
      {tick.isError && (
        <p role="alert" className="mt-2 text-sm font-medium text-warn">
          Could not save. {tick.error.message}
        </p>
      )}
    </Card>
  );
}
