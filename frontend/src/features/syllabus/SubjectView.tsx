import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/components/brand/Icon";
import { Button, Card, cn, ProgressRing } from "@/components/ui";
import { syllabusApi, type TopicStatus, type Unit } from "./api";

const CHOICES: { status: TopicStatus; label: string; on: string }[] = [
  { status: "learning", label: "Learning", on: "border-amb bg-amb text-onamb" },
  { status: "done", label: "Done", on: "border-ok bg-ok text-bg" },
];
const DOTS: Record<TopicStatus, string> = {
  not_started: "border-line",
  learning: "border-amb bg-amb",
  done: "border-ok bg-ok",
};

/** One unit that opens and closes, with its own count of finished topics. */
function UnitCard({
  unit,
  marks,
  startOpen,
  saving,
  onMark,
}: {
  unit: Unit;
  marks: Record<string, TopicStatus>;
  startOpen: boolean;
  saving: boolean;
  onMark: (topicId: string, status: TopicStatus) => void;
}) {
  // decided once, so finishing the last topic does not snap the unit shut
  const [initiallyOpen] = useState(startOpen);
  const done = unit.topics.filter((t) => marks[t._id] === "done").length;
  const complete = unit.topics.length > 0 && done === unit.topics.length;

  return (
    <details open={initiallyOpen} className="group rounded-[22px] border border-line bg-card">
      <summary className="flex cursor-pointer list-none items-center gap-3.5 p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
        <span
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-[30%] font-display text-base font-bold",
            complete ? "bg-ok text-bg" : "bg-brand text-white",
          )}
        >
          {complete ? <Icon name="check" size={20} strokeWidth={2.6} /> : unit.number}
        </span>
        <span className="min-w-0 flex-1">
          <h3 className="font-display leading-snug font-semibold break-words">
            Unit {unit.number}: {unit.title}
          </h3>
          <span className="text-xs font-semibold text-mute">
            {done} of {unit.topics.length} done
            {unit.hours ? ` · ${unit.hours} hours` : ""}
          </span>
        </span>
        <Icon
          name="arrow"
          size={18}
          className="shrink-0 text-mute transition-transform group-open:rotate-90"
        />
      </summary>
      <div className="border-t border-line px-4 pb-2 sm:px-5">
        {unit.topics.length === 0 ? (
          <p className="py-3 text-sm text-mute">No topics yet.</p>
        ) : (
          <ul className="divide-y divide-line">
            {unit.topics.map((topic) => {
              const status = marks[topic._id] ?? "not_started";
              return (
                <li key={topic._id} className="flex flex-wrap items-center gap-3 py-3">
                  <span
                    aria-hidden="true"
                    className={cn("size-3 shrink-0 rounded-full border-2", DOTS[status])}
                  />
                  <span className="min-w-[160px] flex-1 text-sm font-medium break-words">
                    {topic.title}
                  </span>
                  <div
                    role="group"
                    aria-label={`Progress for ${topic.title}`}
                    className="flex gap-1.5"
                  >
                    {CHOICES.map((choice) => (
                      <button
                        key={choice.status}
                        type="button"
                        aria-pressed={status === choice.status}
                        disabled={saving}
                        // Pressing the selected button again clears the mark.
                        onClick={() =>
                          onMark(
                            topic._id,
                            status === choice.status ? "not_started" : choice.status,
                          )
                        }
                        className={cn(
                          "cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors disabled:opacity-60",
                          status === choice.status
                            ? choice.on
                            : "border-line text-mute hover:border-pri hover:text-pri",
                        )}
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </details>
  );
}

/** One subject: its units and topics, with the student's own marks. */
export function SubjectView({ id }: { id: string }) {
  const queryClient = useQueryClient();
  const tree = useQuery({ queryKey: ["subject", id], queryFn: () => syllabusApi.subject(id) });
  const mine = useQuery({ queryKey: ["progress", id], queryFn: () => syllabusApi.status(id) });
  const save = useMutation({
    mutationFn: syllabusApi.setStatus,
    // Also refreshes the subject list and the Home page, which share the "progress" key.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["progress"] }),
  });

  if (tree.isError || mine.isError)
    return (
      <Card>
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load this subject.
        </p>
        <Button
          onClick={() => {
            void tree.refetch();
            void mine.refetch();
          }}
        >
          Try again
        </Button>
      </Card>
    );
  if (!tree.data || !mine.data) return <p className="text-mute">Loading the subject…</p>;

  const { name, code, units } = tree.data;
  const { total, done, learning, percent, topics } = mine.data;
  // open the unit the student is working through
  const current = units.find((u) => u.topics.some((t) => topics[t._id] !== "done")) ?? units[0];
  const counts = [
    { label: "done", value: done, style: "text-ok" },
    { label: "learning", value: learning, style: "text-ambt" },
    { label: "left", value: total - done - learning, style: "text-pri" },
  ];

  return (
    <div className="min-w-0 space-y-3">
      <Card className="flex flex-wrap items-center gap-5">
        <ProgressRing percent={percent} size={96} />
        <div className="min-w-[180px] flex-1">
          <span className="rounded-full bg-soft px-2.5 py-1 text-xs font-bold text-pri">
            {code}
          </span>
          <h2 className="mt-2 font-display text-xl font-bold break-words sm:text-2xl">{name}</h2>
          <p className="mt-1 text-sm text-mute">
            {done} of {total} topics done
          </p>
        </div>
        <dl className="flex gap-2.5">
          {counts.map((c) => (
            <div key={c.label} className="min-w-[72px] rounded-2xl bg-bg2 px-3 py-2 text-center">
              <dd className={cn("font-display text-2xl font-extrabold", c.style)}>{c.value}</dd>
              <dt className="text-xs font-semibold text-mute">{c.label}</dt>
            </div>
          ))}
        </dl>
      </Card>

      {save.isError && (
        <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
          Could not save. {save.error.message}
        </p>
      )}
      {units.length === 0 && (
        <Card>
          <p className="text-sm text-mute">No units have been added to this subject yet.</p>
        </Card>
      )}
      {units.map((unit) => (
        <UnitCard
          key={unit._id}
          unit={unit}
          marks={topics}
          startOpen={unit._id === current?._id}
          saving={save.isPending}
          onMark={(topicId, status) => save.mutate({ topicId, status })}
        />
      ))}
    </div>
  );
}
