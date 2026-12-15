import { cn } from "./cn";

/** A round progress bar with the number inside. The number is read out; the circle is decoration. */
export function ProgressRing({
  percent,
  size = 48,
  className,
  color,
}: {
  /** null = nothing to measure yet */
  percent: number | null;
  size?: number;
  className?: string;
  /** Stroke class for the filled part. Default: violet, green at 100. */
  color?: string;
}) {
  const value = percent ?? 0;
  const stroke = Math.max(4, Math.round(size / 11));
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <span
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} aria-hidden="true" className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-soft"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - value / 100)}
          className={cn(
            "transition-[stroke-dashoffset] duration-700",
            value > 0
              ? (color ?? (value === 100 ? "stroke-ok" : "stroke-pri"))
              : "stroke-transparent",
          )}
        />
      </svg>
      <span
        className="absolute font-display font-bold"
        style={{ fontSize: Math.round(size * 0.24) }}
      >
        {percent === null ? "-" : `${percent}%`}
      </span>
    </span>
  );
}
