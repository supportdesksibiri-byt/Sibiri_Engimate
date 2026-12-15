import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Card, CardHeader, IconTile, Input } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { labsApi } from "./api";

const EXAMPLES = [
  { name: "Verification of Ohm's law", lab: "Electrical lab" },
  { name: "Simple pendulum", lab: "Physics lab" },
  { name: "Acid-base titration", lab: "Chemistry lab" },
];

/** Viva practice (F-25). Answers start hidden so the student tries first. */
export default function LabsPage() {
  usePageMeta("Lab viva practice - EngiMate", "Practise viva questions before your lab exam.");
  const [experiment, setExperiment] = useState("");
  const queryClient = useQueryClient();
  const viva = useMutation({
    mutationFn: labsApi.viva,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["ai", "usage"] }),
  });
  const ready = experiment.trim().length >= 3;

  function start(name: string) {
    if (viva.isPending) return;
    setExperiment(name);
    viva.mutate({ experiment: name.trim() });
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ready) start(experiment);
  };

  return (
    <div className="mt-6 animate-rise space-y-5">
      <Card>
        <CardHeader icon="flask" tone="brand" title="Lab viva practice" />
        <p className="mt-3 text-sm text-mute">
          Type your experiment. EngiMate asks what the examiner is likely to ask.
        </p>
        <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <Input
              label="Experiment name"
              placeholder="For example: Verification of Ohm's law"
              maxLength={120}
              value={experiment}
              onChange={(e) => setExperiment(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={!ready} loading={viva.isPending}>
            Get questions
          </Button>
        </form>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {EXAMPLES.map(({ name, lab }) => (
            <button
              key={name}
              type="button"
              disabled={viva.isPending}
              onClick={() => start(name)}
              className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-3 text-left transition hover:-translate-y-0.5 hover:border-pri disabled:opacity-60"
            >
              <IconTile name="flask" tone="amber" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{name}</span>
                <span className="block text-xs text-mute">{lab}</span>
              </span>
            </button>
          ))}
        </div>
        {viva.isPending && (
          <p role="status" className="mt-3 text-sm text-mute">
            The AI is writing your questions. This can take a few minutes.
          </p>
        )}
        {viva.isError && (
          <p role="alert" className="mt-3 text-sm font-medium text-warn">
            {viva.error.message}
          </p>
        )}
      </Card>

      {viva.data && (
        <Card>
          <h2 className="font-display text-lg font-bold break-words">
            {viva.variables.experiment}
          </h2>
          <p className="text-xs font-bold text-pri">{viva.data.questions.length} questions</p>
          <p className="mt-1 text-sm text-mute">
            Say your answer out loud first, then open the question to check.
          </p>
          <ol className="mt-3 space-y-2.5">
            {viva.data.questions.map((q, i) => (
              // the key includes the question so a new set starts closed
              <li key={q.question}>
                <details className="group rounded-2xl border border-line p-3 transition-colors open:border-pri">
                  <summary className="flex cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[30%] bg-soft font-display text-sm font-bold text-pri">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1 font-semibold break-words">{q.question}</span>
                    <span
                      aria-hidden="true"
                      className="text-xl leading-none text-pri transition-transform group-open:rotate-45"
                    >
                      +
                    </span>
                  </summary>
                  <p className="mt-3 rounded-xl bg-soft p-3 text-[15px] break-words">{q.answer}</p>
                </details>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-xs text-mute">
            Written by AI. It can be wrong, so check with your lab manual or teacher.
          </p>
        </Card>
      )}
    </div>
  );
}
