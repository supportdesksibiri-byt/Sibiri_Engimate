import { useId, useState, type InputHTMLAttributes } from "react";
import { Icon, type IconName } from "@/components/brand/Icon";
import { cn } from "./cn";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: string;
  /** small drawing inside the box, on the left */
  icon?: IconName;
};

export function Input({ label, error, hint, icon, className, id, type, ...rest }: Props) {
  const auto = useId();
  const inputId = id ?? auto;
  const isPassword = type === "password";
  const [reveal, setReveal] = useState(false);
  const noteId = error ? `${inputId}-err` : hint ? `${inputId}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={inputId} className="block text-sm font-semibold text-ink">
        {label}
      </label>
      <div className="relative">
        {icon && (
          <Icon
            name={icon}
            size={18}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-mute"
          />
        )}
        <input
          id={inputId}
          type={isPassword && reveal ? "text" : type}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={noteId}
          className={cn(
            "w-full rounded-xl border border-line bg-bg2 px-3.5 py-2.5 text-[15px] text-ink outline-none placeholder:text-mute focus:border-pri focus:ring-2 focus:ring-pri/25",
            isPassword && "pr-16",
            icon && "pl-11",
            error && "border-warn",
            className,
          )}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setReveal((r) => !r)}
            aria-pressed={reveal}
            aria-controls={inputId}
            className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-pri hover:bg-soft"
          >
            {reveal ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {error ? (
        <p id={noteId} role="alert" className="text-xs font-medium text-warn">
          {error}
        </p>
      ) : (
        hint && (
          <p id={noteId} className="text-xs text-mute">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
