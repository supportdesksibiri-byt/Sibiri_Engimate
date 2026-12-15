import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Card, cn } from "@/components/ui";
import { dashboardApi } from "@/features/dashboard/api";
import { usePageMeta } from "@/lib/usePageMeta";
import { QuestionList } from "./QuestionList";

/** Previous year question papers (F-27). */
export default function ExamsPage() {
  usePageMeta("Exams - EngiMate", "Previous year questions for your subjects.");
  const [params, setParams] = useSearchParams();
  const progress = useQuery({ queryKey: ["progress"], queryFn: dashboardApi.progress });

  if (progress.isError)
    return (
      <Card className="mt-6">
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load your subjects.
        </p>
        <Button onClick={() => void progress.refetch()}>Try again</Button>
      </Card>
    );
  if (!progress.data) return <p className="mt-6 text-mute">Loading your subjects…</p>;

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
  const query = params.get("q")?.trim().slice(0, 100) ?? "";

  return (
    <div className="mt-6 max-w-4xl animate-rise space-y-4">
      <div role="group" aria-label="Subject" className="flex flex-wrap gap-2">
        {subjects.map((s) => (
          <button
            key={s._id}
            type="button"
            aria-pressed={s._id === selected._id}
            onClick={() => setParams({ subject: s._id, ...(query && { q: query }) })}
            className={cn(
              "cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition",
              s._id === selected._id
                ? "border-transparent bg-brand text-white shadow-glow"
                : "border-line bg-card text-mute hover:border-pri hover:text-pri",
            )}
          >
            {s.name}
          </button>
        ))}
      </div>
      <QuestionList
        key={`${selected._id}:${query}`}
        subjectId={selected._id}
        initialQuery={query}
      />
    </div>
  );
}
