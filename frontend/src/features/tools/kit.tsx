import { useState, type ReactNode } from "react";
import { cn } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";

/** Says clearly that a screen is only a design until its backend step is built. */
export function Preview({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-amb p-3 text-sm font-medium text-ambt">
      Preview: {children}
    </p>
  );
}

/** A row of pill buttons where one is chosen. */
export function Pills<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { id: T; label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
          className={cn(
            "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold",
            value === o.id
              ? "border-transparent bg-brand text-white"
              : "border-line text-mute hover:bg-soft",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * State kept in this browser only, for work that has no server storage yet.
 * Each account has its own copy, so people sharing a computer do not see each other's work.
 */
export function useSaved<T>(name: string, initial: T) {
  const { user } = useAuth();
  const key = `${name}:${user?.id ?? "guest"}`;
  const [value, setValue] = useState<T>(() => {
    try {
      const text = localStorage.getItem(key);
      return text ? (JSON.parse(text) as T) : initial;
    } catch {
      return initial;
    }
  });
  const save = (next: T | ((now: T) => T)) =>
    setValue((now) => {
      const result = typeof next === "function" ? (next as (now: T) => T)(now) : next;
      localStorage.setItem(key, JSON.stringify(result));
      return result;
    });
  return [value, save] as const;
}

export function download(name: string, text: string, type = "text/plain") {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
