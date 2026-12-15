import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Button, Card, CardHeader, cn, Select } from "@/components/ui";
import { MicButton } from "@/features/tools/MicButton";
import { usePageMeta } from "@/lib/usePageMeta";
import { englishApi } from "./api";
import { Feedback } from "./Feedback";
import { Score } from "./Score";
import { WordOfTheDay } from "./WordOfTheDay";

const LEVELS = [
  { level: "easy", label: "Easy" },
  { level: "medium", label: "Medium" },
  { level: "hard", label: "Hard (job interview)" },
] as const;
const MIN = 10;
const MAX = 2000;

function Selected({ id }: { id: string }) {
  const attempt = useQuery({
    queryKey: ["english", "attempt", id],
    queryFn: () => englishApi.get(id),
  });
  if (attempt.isError)
    return (
      <Card>
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load this attempt.
        </p>
        <Button onClick={() => void attempt.refetch()}>Try again</Button>
      </Card>
    );
  if (!attempt.data) return <p className="text-mute">Loading the feedback…</p>;
  return <Feedback attempt={attempt.data} />;
}

/** English practice with AI feedback (F-54), typed or spoken. */
export default function EnglishPage() {
  usePageMeta("English practice - EngiMate", "Practise English and get feedback.");
  const [params, setParams] = useSearchParams();
  const [picked, setPicked] = useState("");
  const [answer, setAnswer] = useState("");
  const queryClient = useQueryClient();
  const prompts = useQuery({ queryKey: ["english", "prompts"], queryFn: englishApi.prompts });
  const attempts = useQuery({ queryKey: ["english", "list"], queryFn: englishApi.list });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["english", "list"] });

  const check = useMutation({
    mutationFn: englishApi.check,
    onSuccess: async (attempt) => {
      queryClient.setQueryData(["english", "attempt", attempt._id], attempt);
      await refresh();
      setAnswer("");
      setParams({ attempt: attempt._id });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["ai", "usage"] }),
  });
  const remove = useMutation({
    mutationFn: englishApi.remove,
    onSuccess: async (_data, removed) => {
      if (params.get("attempt") === removed) setParams({});
      await refresh();
    },
  });

  const promptId = picked || prompts.data?.[0]?.id || "";
  const ready = Boolean(promptId) && answer.trim().length >= MIN;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ready && !check.isPending) check.mutate({ promptId, answer: answer.trim() });
  };
  const selected = params.get("attempt");
  const scores = attempts.data?.map((a) => a.score) ?? [];
  const average = scores.length ? scores.reduce((n, s) => n + s, 0) / scores.length : null;

  if (prompts.isError || attempts.isError)
    return (
      <Card className="mt-6">
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load English practice.
        </p>
        <Button
          onClick={() => {
            void prompts.refetch();
            void attempts.refetch();
          }}
        >
          Try again
        </Button>
      </Card>
    );
  if (!prompts.data || !attempts.data) return <p className="mt-6 text-mute">Loading…</p>;

  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <div className="min-w-0 space-y-5">
        <Card>
          <CardHeader icon="mic" tone="brand" title="Practise your English" />
          <form onSubmit={submit} className="mt-4 space-y-3">
            <Select label="Task" value={promptId} onChange={(e) => setPicked(e.target.value)}>
              {LEVELS.map(({ level, label }) => (
                <optgroup key={level} label={label}>
                  {prompts.data
                    .filter((p) => p.level === level)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.task}
                      </option>
                    ))}
                </optgroup>
              ))}
            </Select>
            {/* A dropdown cuts long text on a phone, so the task is shown in full there. */}
            <p className="rounded-2xl bg-soft p-4 font-display font-semibold sm:hidden">
              {prompts.data.find((p) => p.id === promptId)?.task}
            </p>
            <textarea
              aria-label="Your answer"
              placeholder="Type your answer in English, a few sentences"
              rows={6}
              maxLength={MAX}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              className="w-full rounded-xl border border-line bg-bg2 px-3.5 py-2.5 text-[15px] text-ink outline-none placeholder:text-mute focus:border-pri focus:ring-2 focus:ring-pri/25"
            />
            <MicButton
              onText={(text) => setAnswer((now) => `${now}${now ? " " : ""}${text}`.slice(0, MAX))}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-mute">
                {answer.length} / {MAX}
              </span>
              <Button type="submit" disabled={!ready} loading={check.isPending}>
                Check my English
              </Button>
            </div>
          </form>
          {check.isPending && (
            <p role="status" className="mt-3 text-sm text-mute">
              The AI is reading your answer. This can take a few minutes.
            </p>
          )}
          {check.isError && (
            <p role="alert" className="mt-3 text-sm font-medium text-warn">
              {check.error.message}
            </p>
          )}
        </Card>
        {selected && <Selected key={selected} id={selected} />}
      </div>

      <div className="min-w-0 space-y-5">
        <WordOfTheDay />
        <Card>
          <CardHeader icon="chart" title="Your practice" />
          {attempts.data.length === 0 ? (
            <p className="mt-2 text-sm text-mute">Your answers and scores appear here.</p>
          ) : (
            <>
              <p className="mt-3 text-sm text-mute">
                Average score <b className="font-display text-xl text-pri">{average!.toFixed(1)}</b>{" "}
                / 10 over {scores.length} {scores.length === 1 ? "answer" : "answers"}
              </p>
              <ul className="mt-3 space-y-2">
                {attempts.data.map((a, i) => (
                  <li
                    key={a._id}
                    className={cn(
                      "flex items-center gap-3 rounded-2xl border pr-3 pl-3 transition-colors hover:border-pri",
                      a._id === selected ? "border-pri bg-soft" : "border-line",
                    )}
                  >
                    <Score score={a.score} />
                    <button
                      type="button"
                      aria-current={a._id === selected || undefined}
                      onClick={() => setParams({ attempt: a._id })}
                      className="min-w-0 flex-1 cursor-pointer py-3 text-left text-sm"
                    >
                      <span className="block font-semibold">{a.task}</span>
                      <span className="text-mute">
                        {a.score} / 10 · {new Date(a.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete answer ${i + 1}`}
                      disabled={remove.isPending}
                      onClick={() => {
                        if (window.confirm("Delete this answer?")) remove.mutate(a._id);
                      }}
                      className="cursor-pointer text-xs font-semibold text-warn disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {remove.isError && (
            <p role="alert" className="mt-2 text-sm font-medium text-warn">
              Could not delete. {remove.error.message}
            </p>
          )}
        </Card>
      </div>
    </div>
  );
}
