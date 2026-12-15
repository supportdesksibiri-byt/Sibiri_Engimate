import { useMutation } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Button, Card, CardHeader, cn, Select } from "@/components/ui";
import { SubjectPicker } from "@/features/tools/SubjectPicker";
import { usePageMeta } from "@/lib/usePageMeta";
import { allQuestions } from "./allQuestions";
import type { Question } from "./api";

/** A university paper gives about 180 minutes for 70 marks. */
const MINUTES_PER_MARK = 2.5;

function shuffle<T>(list: T[]) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function Paper({ questions, onClose }: { questions: Question[]; onClose: () => void }) {
  const total = questions.reduce((n, q) => n + q.marks, 0);
  const [left, setLeft] = useState(Math.ceil(total * MINUTES_PER_MARK) * 60);
  const [finished, setFinished] = useState(false);
  const [got, setGot] = useState<string[]>([]);
  const over = finished || left <= 0;

  useEffect(() => {
    if (over) return;
    const timer = setInterval(() => setLeft((s) => s - 1), 1000);
    return () => clearInterval(timer);
  }, [over]);

  const score = questions.filter((q) => got.includes(q._id)).reduce((n, q) => n + q.marks, 0);
  return (
    <div className="space-y-4">
      <div className="sticky top-2 z-10 flex flex-wrap items-center justify-between gap-3 rounded-[22px] bg-brand p-5 text-white">
        <p className="font-display text-xl font-bold">
          {over ? `Your score: ${score} / ${total}` : `${total} marks`}
        </p>
        {!over && (
          <span role="timer" className="font-display text-2xl font-bold tabular-nums">
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </span>
        )}
        <Button variant="amber" onClick={over ? onClose : () => setFinished(true)}>
          {over ? "New test" : "Finish test"}
        </Button>
      </div>
      {over && (
        <p className="text-sm text-mute">Tick the questions you answered well to see your score.</p>
      )}
      <ol className="space-y-3">
        {questions.map((q, i) => (
          <li key={q._id}>
            <Card className={cn("p-4", got.includes(q._id) && "border-ok")}>
              <p className="text-sm break-words whitespace-pre-wrap">
                <b>{i + 1}.</b> {q.text}
              </p>
              <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs font-bold text-pri">
                <span>
                  {q.marks} marks · {q.year}
                </span>
                {over && (
                  <label className="flex cursor-pointer items-center gap-2 text-ink">
                    <input
                      type="checkbox"
                      checked={got.includes(q._id)}
                      onChange={(e) =>
                        setGot(
                          e.target.checked ? [...got, q._id] : got.filter((id) => id !== q._id),
                        )
                      }
                    />
                    I got this
                  </label>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Setup({ subjectId }: { subjectId: string }) {
  const [count, setCount] = useState("5");
  const [paper, setPaper] = useState<Question[] | null>(null);
  const start = useMutation({
    mutationFn: () => allQuestions(subjectId),
    onSuccess: (all) => setPaper(shuffle(all).slice(0, Number(count))),
  });

  if (paper?.length) return <Paper questions={paper} onClose={() => setPaper(null)} />;
  return (
    <Card>
      <CardHeader icon="exam" tone="brand" title="Make a practice paper" />
      <div className="mt-4 max-w-sm space-y-3">
        <Select
          label="Number of questions"
          value={count}
          onChange={(e) => setCount(e.target.value)}
        >
          {["5", "10", "15", "20"].map((n) => (
            <option key={n}>{n}</option>
          ))}
        </Select>
        <Button loading={start.isPending} onClick={() => start.mutate()}>
          Start test
        </Button>
        {paper && <p className="text-sm text-mute">No papers are added for this subject yet.</p>}
        {start.error && (
          <p role="alert" className="text-sm font-semibold text-warn">
            {start.error.message}
          </p>
        )}
      </div>
    </Card>
  );
}

/** A timed test made from past paper questions (F-30). */
export default function MockTestPage() {
  usePageMeta("Mock test - EngiMate", "Practise with a timed paper.");
  return (
    <div className="mt-6">
      <SubjectPicker>{(id) => <Setup subjectId={id} />}</SubjectPicker>
    </div>
  );
}
