import { cn } from "@/components/ui";

export type BadgeTone = "late" | "soon" | "later" | "done";

const TONES: Record<BadgeTone, string> = {
  late: "bg-warn text-bg",
  soon: "bg-sun text-onamb",
  later: "bg-soft text-pri",
  done: "border border-line text-ok",
};

/** Day and month of a deadline. Decoration: the date is also written out next to it. */
export function DateBadge({ iso, tone }: { iso: string; tone: BadgeTone }) {
  const date = new Date(iso);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-12 shrink-0 flex-col items-center justify-center rounded-xl font-display text-[17px] leading-none font-bold",
        TONES[tone],
      )}
    >
      {date.getDate()}
      <span className="text-[10px] font-semibold uppercase">
        {date.toLocaleString("en", { month: "short" })}
      </span>
    </span>
  );
}
