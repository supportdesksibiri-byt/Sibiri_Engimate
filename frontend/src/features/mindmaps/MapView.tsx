import { cn } from "@/components/ui";
import type { MindMap } from "./api";

const COLORS = ["#6a1b9a", "#ffb300", "#1e88e5", "#2e7d32", "#d81b60", "#00897b"];

/** The topic on top, a trunk down the middle and the branches growing out on both sides. */
export function MapView({ map }: { map: MindMap }) {
  return (
    <figure aria-label={`Mind map: ${map.title}`}>
      <figcaption className="mx-auto w-fit max-w-full rounded-full bg-brand px-8 py-3.5 text-center font-display text-lg font-bold break-words text-white shadow-glow">
        {map.title}
      </figcaption>
      <div aria-hidden="true" className="mx-auto h-6 w-0.5 bg-line" />
      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute top-0 bottom-8 left-1/2 hidden w-0.5 -translate-x-1/2 bg-line sm:block"
        />
        <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2">
          {map.branches.map((branch, i) => {
            const color = COLORS[i % COLORS.length];
            return (
              <li
                key={`${i}-${branch.title}`}
                className="relative rounded-2xl border border-line bg-bg p-4"
                style={{ borderTopColor: color, borderTopWidth: 4 }}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute top-7 hidden h-0.5 w-5 sm:block",
                    i % 2 ? "right-full" : "left-full",
                  )}
                  style={{ background: color }}
                />
                <h3 className="font-display font-semibold break-words">{branch.title}</h3>
                <ul className="mt-2 space-y-1.5">
                  {branch.points.map((point, j) => (
                    <li key={j} className="flex gap-2 text-sm">
                      <span
                        aria-hidden="true"
                        className="mt-[7px] size-1.5 shrink-0 rounded-full"
                        style={{ background: color }}
                      />
                      <span className="min-w-0 break-words">{point}</span>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    </figure>
  );
}
