import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card, CardHeader, Input, ProgressRing } from "@/components/ui";
import { dashboardApi } from "@/features/dashboard/api";
import { useSaved } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";
import { daysUntil } from "./examDate";

const REVISION_DAYS = 2;

/** A revision plan counting down to the exam (F-29). The date is kept in this browser. */
export default function ExamModePage() {
  usePageMeta("Exam mode - EngiMate", "A revision plan for your exam date.");
  const [date, setDate] = useSaved("em_exam_date", "");
  const progress = useQuery({ queryKey: ["progress"], queryFn: dashboardApi.progress });
  const days = date ? daysUntil(date) : 0;
  const study = Math.max(1, days - REVISION_DAYS);
  const subjects = progress.data?.subjects ?? [];
  const left = subjects.reduce((n, s) => n + s.total - s.done, 0);

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-brand p-6 text-white">
        <div>
          <h2 className="font-display text-2xl font-bold">
            {days > 0 ? `${days} days to your exam` : "When is your exam?"}
          </h2>
          <p className="mt-1 text-sm text-white/80">
            {days > 0 && left > 0
              ? `Finish ${Math.ceil(left / study)} ${Math.ceil(left / study) === 1 ? "topic" : "topics"} a day to keep ${REVISION_DAYS} days for revision.`
              : "Pick the date of your first paper."}
          </p>
        </div>
        <div className="w-52 rounded-2xl bg-card p-3 text-ink">
          <Input
            label="Exam date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </div>
      </div>

      {progress.isError && (
        <p role="alert" className="text-sm font-semibold text-warn">
          Could not load your subjects.
        </p>
      )}
      {progress.data && subjects.length === 0 && (
        <Card className="border-dashed text-center">
          <p className="text-sm text-mute">Your subjects appear here after setup.</p>
        </Card>
      )}
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {subjects.map((s) => (
          <Card key={s._id} className="flex items-center gap-4">
            <ProgressRing percent={s.percent} />
            <div className="min-w-0">
              <h3 className="font-display font-semibold break-words">{s.name}</h3>
              <p className="text-sm text-mute">
                {s.total - s.done} of {s.total} topics left
              </p>
              {days > 0 && s.total > s.done && (
                <p className="text-xs font-bold text-pri">
                  {Math.ceil((s.total - s.done) / study)} a day
                </p>
              )}
            </div>
          </Card>
        ))}
      </div>

      {days > 0 && (
        <Card>
          <CardHeader icon="cal" tone="amber" title="The last two days" />
          <p className="mt-3 text-sm text-mute">
            Read your formula sheets, solve one{" "}
            <Link to="/student/exams/mock" className="font-semibold text-pri">
              mock test
            </Link>{" "}
            and look at the{" "}
            <Link to="/student/exams/repeated" className="font-semibold text-pri">
              repeated questions
            </Link>
            .
          </p>
        </Card>
      )}
    </div>
  );
}
