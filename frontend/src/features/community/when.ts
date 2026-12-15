const UNITS = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["day", 86_400],
  ["hour", 3600],
  ["minute", 60],
] as const;

/** "2 hours ago", "yesterday", "just now". */
export function when(iso: string, now = Date.now()) {
  const seconds = (now - new Date(iso).getTime()) / 1000;
  for (const [unit, size] of UNITS)
    if (seconds >= size)
      return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
        -Math.floor(seconds / size),
        unit,
      );
  return "just now";
}
