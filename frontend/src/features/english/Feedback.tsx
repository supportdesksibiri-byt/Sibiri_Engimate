import { Card, Fixes, Tips } from "@/components/ui";
import type { Attempt } from "./api";
import { Score } from "./Score";

const h3 = "mt-5 font-display font-semibold";

/** What the AI said about one answer. */
export function Feedback({ attempt }: { attempt: Attempt }) {
  return (
    <Card className="animate-rise">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 flex-1 font-display text-lg font-bold break-words">
          {attempt.task}
        </h2>
        <p className="flex items-center gap-2">
          <Score score={attempt.score} large />
          <span className="text-sm text-mute">/ 10</span>
        </p>
      </div>

      <h3 className={h3}>You wrote</h3>
      <p className="mt-1 text-sm break-words whitespace-pre-wrap text-mute">{attempt.answer}</p>

      <h3 className={h3}>Better English</h3>
      <p className="mt-2 rounded-2xl bg-soft p-4 text-[15px] break-words whitespace-pre-wrap">
        {attempt.corrected}
      </p>

      {attempt.mistakes.length > 0 && (
        <>
          <h3 className={h3}>Mistakes</h3>
          <Fixes fixes={attempt.mistakes} />
        </>
      )}

      {attempt.tips.length > 0 && (
        <>
          <h3 className={h3}>Tips</h3>
          <Tips tips={attempt.tips} />
        </>
      )}

      <p className="mt-5 text-xs text-mute">
        Checked by AI. It can be wrong, so ask a teacher if something looks odd.
      </p>
    </Card>
  );
}
