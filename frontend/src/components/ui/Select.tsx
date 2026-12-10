import { useId, type SelectHTMLAttributes } from "react";
import { cn } from "./cn";

type Props = SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string };

export function Select({ label, error, className, id, children, ...rest }: Props) {
  const auto = useId();
  const selectId = id ?? auto;
  return (
    <div className="space-y-1.5">
      <label htmlFor={selectId} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${selectId}-err` : undefined}
        className={cn(
          "w-full cursor-pointer rounded-xl border border-line bg-bg2 px-3 py-2.5 text-[15px] text-ink outline-none focus:border-pri focus:ring-2 focus:ring-pri/25",
          error && "border-warn",
          className,
        )}
        {...rest}
      >
        {children}
      </select>
      {error && (
        <p id={`${selectId}-err`} role="alert" className="text-xs font-medium text-warn">
          {error}
        </p>
      )}
    </div>
  );
}
