import { useQuery } from "@tanstack/react-query";
import { Button, Card } from "@/components/ui";
import { syllabusApi } from "@/features/syllabus/api";

/** The units and topics of one subject, to read. */
export function SubjectOutline({ id }: { id: string }) {
  const tree = useQuery({ queryKey: ["subject", id], queryFn: () => syllabusApi.subject(id) });
  if (tree.isError)
    return (
      <Card>
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load the syllabus.
        </p>
        <Button onClick={() => void tree.refetch()}>Try again</Button>
      </Card>
    );
  if (!tree.data) return <p className="text-mute">Loading the syllabus…</p>;

  return (
    <Card>
      {tree.data.units.length === 0 && (
        <p className="text-sm text-mute">No units have been added to this subject yet.</p>
      )}
      {tree.data.units.map((unit) => (
        <section key={unit._id} className="mb-3 rounded-2xl border border-line p-4 last:mb-0">
          <h3 className="flex items-center gap-3 font-display font-semibold">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-[30%] bg-soft text-sm font-bold text-pri"
            >
              {unit.number}
            </span>
            <span className="min-w-0 break-words">
              Unit {unit.number}: {unit.title}
            </span>
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm sm:pl-16">
            {unit.topics.map((topic) => (
              <li key={topic._id}>{topic.title}</li>
            ))}
          </ul>
        </section>
      ))}
    </Card>
  );
}
