/** A grade point out of 10, shown inside a ring that fills up with it. */
export function GradeRing({ value, size = 104 }: { value: number | undefined; size?: number }) {
  const stroke = Math.round(size / 11);
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} aria-hidden="true" className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          className="stroke-card"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - (value ?? 0) / 10)}
          className={
            value ? "stroke-pri transition-[stroke-dashoffset] duration-700" : "stroke-transparent"
          }
        />
      </svg>
      <span
        className="absolute font-display font-extrabold"
        style={{ fontSize: Math.round(size * 0.24) }}
      >
        {value === undefined ? "-" : value.toFixed(2)}
      </span>
    </span>
  );
}
