import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader } from "@/components/ui";
import { syllabusApi } from "@/features/syllabus/api";
import { SubjectPicker } from "@/features/tools/SubjectPicker";
import { usePageMeta } from "@/lib/usePageMeta";
import { allQuestions, repeated } from "./allQuestions";

function Analysis({ subjectId }: { subjectId: string }) {
  const questions = useQuery({
    queryKey: ["exams", "all", subjectId],
    queryFn: () => allQuestions(subjectId),
  });
  const subject = useQuery({
    queryKey: ["syllabus", subjectId],
    queryFn: () => syllabusApi.subject(subjectId),
  });
  if (questions.isError)
    return (
      <p role="alert" className="text-sm font-semibold text-warn">
        Could not load the papers.
      </p>
    );
  if (!questions.data) return <p className="text-sm text-mute">Reading the papers…</p>;
  if (questions.data.length === 0)
    return (
      <Card className="border-dashed text-center">
        <p className="text-sm text-mute">No papers are added for this subject yet.</p>
      </Card>
    );

  const units = (subject.data?.units ?? []).map((u) => ({
    name: `Unit ${u.number}: ${u.title}`,
    marks: questions.data.filter((q) => q.unitId === u._id).reduce((n, q) => n + q.marks, 0),
  }));
  const top = Math.max(1, ...units.map((u) => u.marks));
  const list = repeated(questions.data);

  return (
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <Card>
        <CardHeader icon="chart" tone="brand" title="Marks asked from each unit" />
        <ul className="mt-4 space-y-3">
          {units.map((u) => (
            <li key={u.name} className="text-sm">
              <div className="flex justify-between gap-3">
                <span className="min-w-0 break-words">{u.name}</span>
                <b className="shrink-0 text-pri">{u.marks}</b>
              </div>
              <div className="mt-1 h-2 rounded-full bg-soft">
                <div
                  className="h-2 rounded-full bg-sun"
                  style={{ width: `${(u.marks / top) * 100}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <CardHeader icon="exam" tone="amber" title="Asked more than once" />
        {list.length === 0 ? (
          <p className="mt-3 text-sm text-mute">No question repeats with the same words yet.</p>
        ) : (
          <ul className="mt-4 space-y-2.5">
            {list.map((g) => (
              <li key={g.text} className="rounded-2xl border border-line p-3 text-sm">
                <p className="break-words">{g.text}</p>
                <p className="mt-1 text-xs font-bold text-pri">
                  {g.times} times · {g.marks} marks · {g.years.join(", ")}
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-3 text-xs text-mute">
          Only the same wording is matched. The same idea in other words is not counted yet.
        </p>
      </Card>
    </div>
  );
}

/** Repeated questions and unit weight (F-28). */
export default function RepeatedPage() {
  usePageMeta("Repeated questions - EngiMate", "What the papers ask most.");
  return (
    <div className="mt-6">
      <SubjectPicker>{(id) => <Analysis subjectId={id} />}</SubjectPicker>
    </div>
  );
}
