import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/components/brand/Icon";
import { Button, Card, CardHeader, cn, Fixes, IconTile, Tips } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { writingApi, type Kind, type Review } from "./api";

const KINDS = [
  { value: "assignment", label: "Assignment", icon: "pen" },
  { value: "report", label: "Report", icon: "book" },
  { value: "email", label: "Email", icon: "chat" },
] as const;
const PROMISES = [
  { icon: "check", text: "Grammar and spelling mistakes, with the reason" },
  { icon: "compass", text: "A short summary of how your writing reads" },
  { icon: "rocket", text: "Ideas to make it clearer and stronger" },
] as const;
const MIN = 30;
const MAX = 4000;
const h3 = "mt-5 font-display font-semibold";

function Result({ review }: { review: Review }) {
  return (
    <Card className="animate-rise">
      <CardHeader
        icon="check"
        title="What the AI found"
        aside={
          review.fixes.length > 0 && (
            <span className="rounded-full bg-warnbg px-3 py-1 font-bold text-warn">
              {review.fixes.length} to fix
            </span>
          )
        }
      />
      <p className="mt-4 rounded-2xl bg-soft p-4 text-[15px] break-words">{review.summary}</p>

      <h3 className={h3}>Mistakes to fix</h3>
      {review.fixes.length === 0 ? (
        <p className="mt-1 text-sm font-medium text-ok">No grammar or spelling mistakes found.</p>
      ) : (
        <Fixes fixes={review.fixes} />
      )}

      {review.suggestions.length > 0 && (
        <>
          <h3 className={h3}>How to make it better</h3>
          <Tips tips={review.suggestions} />
        </>
      )}
      <p className="mt-5 text-xs text-mute">
        Checked by AI. It can miss mistakes or be wrong, so read it once yourself.
      </p>
    </Card>
  );
}

/** Writing studio (F-52). It checks the student's writing; it never writes the work for them. */
export default function WritingPage() {
  usePageMeta("Writing studio - EngiMate", "Check your assignments, reports and emails.");
  const [kind, setKind] = useState<Kind>("assignment");
  const [text, setText] = useState("");
  const queryClient = useQueryClient();
  const check = useMutation({
    mutationFn: writingApi.check,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["ai", "usage"] }),
  });
  const ready = text.trim().length >= MIN;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (ready && !check.isPending) check.mutate({ kind, text: text.trim() });
  };

  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
      <Card>
        <CardHeader icon="pen" tone="brand" title="Check your writing" />
        <p className="mt-3 text-sm text-mute">
          Write it yourself, then paste it here. EngiMate points out mistakes and how to improve.
        </p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <div role="group" aria-label="What is it?" className="grid grid-cols-3 gap-2">
            {KINDS.map((k) => (
              <button
                key={k.value}
                type="button"
                aria-pressed={kind === k.value}
                onClick={() => setKind(k.value)}
                className={cn(
                  "flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border py-3 text-sm font-semibold transition-colors",
                  kind === k.value
                    ? "border-transparent bg-brand text-white shadow-glow"
                    : "border-line text-mute hover:border-pri hover:text-pri",
                )}
              >
                <Icon name={k.icon} size={20} />
                {k.label}
              </button>
            ))}
          </div>
          <textarea
            aria-label="Your writing"
            placeholder="Paste your text here"
            rows={14}
            maxLength={MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-xl border border-line bg-bg2 px-3.5 py-2.5 text-[15px] text-ink outline-none placeholder:text-mute focus:border-pri focus:ring-2 focus:ring-pri/25"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-mute">
              {text.length} / {MAX} · Your text is not saved
            </span>
            <Button type="submit" disabled={!ready} loading={check.isPending}>
              Check my writing
            </Button>
          </div>
        </form>
        {check.isPending && (
          <p role="status" className="mt-3 text-sm text-mute">
            The AI is reading your text. This can take a few minutes.
          </p>
        )}
        {check.isError && (
          <p role="alert" className="mt-3 text-sm font-medium text-warn">
            {check.error.message}
          </p>
        )}
      </Card>

      {check.data ? (
        <Result review={check.data} />
      ) : (
        <Card className="border-dashed">
          <p className="font-display font-semibold">
            The mistakes and suggestions will appear here.
          </p>
          <ul className="mt-4 space-y-3">
            {PROMISES.map((p) => (
              <li key={p.text} className="flex items-center gap-3 text-sm text-mute">
                <IconTile name={p.icon} size={36} />
                {p.text}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
