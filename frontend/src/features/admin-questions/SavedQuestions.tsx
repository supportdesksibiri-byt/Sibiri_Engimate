import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, CardHeader } from "@/components/ui";
import { Failed, link, useChange } from "@/features/admin-syllabus/parts";
import type { Unit } from "@/features/syllabus/api";
import { adminQuestionsApi, type Session } from "./api";
import { QuestionEditor } from "./QuestionEditor";

/** What is already stored for this paper. */
export function SavedQuestions({
  subjectId,
  year,
  session,
  units,
}: {
  subjectId: string;
  year: number;
  session: Session;
  units: Unit[];
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const saved = useQuery({
    queryKey: ["questions", subjectId, "paper", year, session],
    queryFn: () => adminQuestionsApi.saved(subjectId, year, session),
  });
  const change = useChange();

  return (
    <Card>
      <CardHeader
        icon="exam"
        title={`Saved in this paper${saved.data ? ` (${saved.data.length})` : ""}`}
      />
      {saved.isError ? (
        <div className="mt-2">
          <p role="alert" className="mb-2 text-sm font-medium text-warn">
            Could not load the saved questions.
          </p>
          <Button variant="outline" onClick={() => void saved.refetch()}>
            Try again
          </Button>
        </div>
      ) : !saved.data ? (
        <p className="mt-2 text-sm text-mute">Loading…</p>
      ) : saved.data.length === 0 ? (
        <p className="mt-2 text-sm text-mute">Nothing saved for this year and exam yet.</p>
      ) : (
        <ul className="mt-1 divide-y divide-line">
          {saved.data.map((q, i) => (
            <li key={q._id} className="flex items-start gap-3 py-3 text-sm">
              {editing === q._id ? (
                <QuestionEditor question={q} units={units} onClose={() => setEditing(null)} />
              ) : (
                <>
                  <p className="min-w-0 flex-1 break-words whitespace-pre-wrap">
                    {q.number && <b className="mr-2">{q.number}</b>}
                    {q.text}
                    <span className="ml-2 text-mute">
                      ({q.marks} {q.marks === 1 ? "mark" : "marks"})
                    </span>
                  </p>
                  <button
                    type="button"
                    aria-label={`Edit saved question ${i + 1}`}
                    className={link}
                    disabled={change.isPending}
                    onClick={() => setEditing(q._id)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete saved question ${i + 1}`}
                    disabled={change.isPending}
                    onClick={() => {
                      if (window.confirm("Delete this question?"))
                        change.mutate(() => adminQuestionsApi.remove(q._id));
                    }}
                    className={`${link} text-warn`}
                  >
                    Delete
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <Failed error={change.error} />
    </Card>
  );
}
