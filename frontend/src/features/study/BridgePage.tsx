import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Card, CardHeader, Tips } from "@/components/ui";
import { syllabusApi } from "@/features/syllabus/api";
import { SubjectPicker } from "@/features/tools/SubjectPicker";
import { usePageMeta } from "@/lib/usePageMeta";

function Bridge({ subjectId }: { subjectId: string }) {
  const subject = useQuery({
    queryKey: ["syllabus", subjectId],
    queryFn: () => syllabusApi.subject(subjectId),
  });
  if (subject.isError)
    return (
      <p role="alert" className="text-sm font-semibold text-warn">
        Could not load the topics.
      </p>
    );
  if (!subject.data) return <p className="text-sm text-mute">Loading topics…</p>;
  const topics = subject.data.units.flatMap((u) => u.topics.filter((t) => t.isBridge));
  return (
    <Card>
      <CardHeader icon="compass" tone="brand" title="Revise these school topics first" />
      {topics.length === 0 ? (
        <p className="mt-3 text-sm text-mute">No bridge topics are marked for this subject yet.</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {topics.map((t) => (
            <li
              key={t._id}
              className="rounded-2xl border border-line p-3 text-sm font-medium break-words"
            >
              {t.title}
            </li>
          ))}
        </ul>
      )}
      <Link to="/student/ai" className="mt-3 inline-block text-sm font-semibold text-pri">
        Ask the AI to teach one
      </Link>
    </Card>
  );
}

/** School-to-college bridge course (F-14). */
export default function BridgePage() {
  usePageMeta("Bridge course - EngiMate", "School topics to revise before college ones.");
  return (
    <div className="mt-6 grid items-start gap-5 xl:grid-cols-[3fr_1fr]">
      <SubjectPicker>{(id) => <Bridge subjectId={id} />}</SubjectPicker>
      <Card>
        <CardHeader icon="heart" tone="amber" title="How to use this" />
        <Tips
          tips={[
            "Read one topic a day.",
            "Solve two easy sums from your school book.",
            "Then start the first unit.",
          ]}
        />
      </Card>
    </div>
  );
}
