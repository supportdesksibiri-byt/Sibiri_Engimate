import { useState } from "react";
import { cn } from "@/components/ui/cn";
import { Icon } from "./Icon";

export type CoachAction = { text: string; tag: string };

/** Tick-off list used by the landing demo and the student dashboard (weekly coach, F-46). */
export function useChecklist(count: number, initiallyDone: number[]) {
  const [done, setDone] = useState<Record<number, boolean>>(
    Object.fromEntries(initiallyDone.map((i) => [i, true])),
  );
  const flip = (i: number) => setDone((d) => ({ ...d, [i]: !d[i] }));
  const doneCount = Array.from({ length: count }, (_, i) => done[i]).filter(Boolean).length;
  return { done, flip, doneCount };
}

export function CoachChecklist({
  actions,
  done,
  onFlip,
  roomy,
}: {
  actions: CoachAction[];
  done: Record<number, boolean>;
  onFlip: (i: number) => void;
  roomy?: boolean;
}) {
  return (
    <ul className="flex flex-col gap-2.5">
      {actions.map((a, i) => (
        <li key={a.text}>
          <button
            type="button"
            onClick={() => onFlip(i)}
            aria-pressed={Boolean(done[i])}
            className={cn(
              "flex w-full cursor-pointer items-center gap-3.5 rounded-2xl border border-line text-left text-ink transition-colors",
              roomy ? "px-4 py-3.5" : "px-3.5 py-3",
              done[i] ? "bg-soft" : "bg-card",
            )}
          >
            <span
              className={cn(
                "flex shrink-0 items-center justify-center rounded-[7px] border-2 border-pri text-white",
                roomy ? "size-6" : "size-[22px]",
                done[i] ? "bg-btn" : "bg-transparent",
              )}
            >
              {done[i] && <Icon name="check" size={14} strokeWidth={3} />}
            </span>
            <span className={cn("flex-1 text-[15px] font-medium", done[i] && "line-through")}>
              {a.text}
            </span>
            <span
              className={cn(
                "text-xs font-semibold",
                roomy ? "text-mute" : "rounded-lg bg-soft px-2.5 py-1 text-pri",
              )}
            >
              {a.tag}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
