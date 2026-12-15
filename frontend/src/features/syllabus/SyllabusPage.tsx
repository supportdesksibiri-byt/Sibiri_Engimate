import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Card, cn, ProgressRing } from "@/components/ui";
import { dashboardApi } from "@/features/dashboard/api";
import { usePageMeta } from "@/lib/usePageMeta";
import { SubjectView } from "./SubjectView";

/** The student's syllabus and topic-by-topic progress (F-12, F-13). */
export default function SyllabusPage() {
  usePageMeta("Syllabus - EngiMate", "Your subjects, topics and progress.");
  const [params] = useSearchParams();
  const progress = useQuery({ queryKey: ["progress"], queryFn: dashboardApi.progress });

  if (progress.isError)
    return (
      <Card className="mt-6">
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load your syllabus.
        </p>
        <Button onClick={() => void progress.refetch()}>Try again</Button>
      </Card>
    );
  if (!progress.data) return <p className="mt-6 text-mute">Loading your syllabus…</p>;

  const { syllabusMatched, subjects } = progress.data;
  if (!syllabusMatched || subjects.length === 0)
    return (
      <Card className="mt-6">
        <h2 className="font-display text-lg font-bold">No subjects yet</h2>
        {syllabusMatched ? (
          <p className="mt-2 text-sm text-mute">
            The syllabus for your branch and semester has not been added yet.
          </p>
        ) : (
          <p className="mt-2 text-sm text-mute">
            Choose your branch and semester in{" "}
            <Link to="/student/settings" className="font-semibold text-pri">
              settings
            </Link>{" "}
            to see your subjects.
          </p>
        )}
      </Card>
    );

  const selected = subjects.find((s) => s._id === params.get("subject")) ?? subjects[0]!;

  return (
    <div className="mt-6 grid animate-rise grid-cols-1 items-start gap-5 lg:grid-cols-[290px_1fr]">
      <nav aria-label="Subjects">
        <ul className="flex flex-col gap-2.5">
          {subjects.map((s) => (
            <li key={s._id}>
              <Link
                to={`?subject=${s._id}`}
                aria-current={s._id === selected._id ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-[20px] border p-3.5 text-ink no-underline transition",
                  s._id === selected._id
                    ? "border-pri bg-soft shadow-glow"
                    : "border-line bg-card hover:-translate-y-0.5 hover:border-pri",
                )}
              >
                <ProgressRing percent={s.percent} />
                <span className="min-w-0">
                  <span className="block text-sm leading-snug font-semibold">{s.name}</span>
                  <span className="text-xs text-mute">
                    {s.done} of {s.total} topics
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <SubjectView key={selected._id} id={selected._id} />
    </div>
  );
}
