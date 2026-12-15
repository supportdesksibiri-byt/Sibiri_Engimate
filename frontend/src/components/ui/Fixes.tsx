export type Fix = { wrong: string; right: string; why?: string };

/** Mistakes side by side with the correction: red is what was written, green is what to write. */
export function Fixes({ fixes }: { fixes: Fix[] }) {
  return (
    <ul className="mt-2 space-y-2">
      {fixes.map((fix, i) => (
        <li key={i} className="rounded-2xl border border-line p-3 text-sm break-words">
          <div className="flex flex-wrap items-center gap-2">
            <del className="rounded-lg bg-warnbg px-2 py-0.5 text-warn">{fix.wrong}</del>
            <span aria-label="should be" className="text-mute">
              →
            </span>
            <ins className="rounded-lg border border-ok px-2 py-0.5 font-semibold text-ok no-underline">
              {fix.right}
            </ins>
          </div>
          {fix.why && <p className="mt-1.5 text-mute">{fix.why}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Numbered advice with amber markers. */
export function Tips({ tips }: { tips: string[] }) {
  return (
    <ol className="mt-2 space-y-2">
      {tips.map((tip, i) => (
        <li key={i} className="flex gap-3 text-sm">
          <span
            aria-hidden="true"
            className="flex size-6 shrink-0 items-center justify-center rounded-[30%] bg-sun text-xs font-bold text-onamb"
          >
            {i + 1}
          </span>
          <span className="min-w-0 pt-0.5 break-words">{tip}</span>
        </li>
      ))}
    </ol>
  );
}
