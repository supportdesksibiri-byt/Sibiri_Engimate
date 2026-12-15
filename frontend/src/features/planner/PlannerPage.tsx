import { useQuery } from "@tanstack/react-query";
import { Button, Card } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { plannerApi } from "./api";
import { SummaryCard, TodayCard } from "./AttendanceCards";
import { TimetableCard } from "./TimetableCard";
import { AttendanceHistory } from "./AttendanceHistory";

/** Timetable and attendance (F-41, F-42). */
export default function PlannerPage() {
  usePageMeta("Planner - EngiMate", "Your timetable and attendance.");
  const timetable = useQuery({ queryKey: ["planner", "timetable"], queryFn: plannerApi.timetable });
  const today = useQuery({ queryKey: ["planner", "today"], queryFn: plannerApi.today });
  const summary = useQuery({ queryKey: ["planner", "summary"], queryFn: plannerApi.summary });
  const queries = [timetable, today, summary];

  if (queries.some((q) => q.isError))
    return (
      <Card className="mt-6">
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load your planner.
        </p>
        <Button onClick={() => queries.forEach((q) => void q.refetch())}>Try again</Button>
      </Card>
    );

  if (!timetable.data || !today.data || !summary.data)
    return <p className="mt-6 text-mute">Loading your planner…</p>;

  return (
    <div className="mt-6 space-y-5">
      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <TodayCard today={today.data} />
        <SummaryCard summary={summary.data} />
      </div>
      <TimetableCard classes={timetable.data.classes} />
      <AttendanceHistory />
    </div>
  );
}
