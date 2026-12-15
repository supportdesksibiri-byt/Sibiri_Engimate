import { cn } from "@/components/ui";

/** A score out of 10: green from 8, amber from 5, red below. */
export function Score({ score, large }: { score: number; large?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border-4 font-display font-extrabold",
        large ? "size-16 text-2xl" : "size-11 text-base",
        score >= 8
          ? "border-ok text-ok"
          : score >= 5
            ? "border-amb text-ambt"
            : "border-warn text-warn",
      )}
    >
      {score}
    </span>
  );
}
