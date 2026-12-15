import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

export const field =
  "w-full rounded-xl border border-line bg-bg2 px-3 py-2 text-[15px] text-ink outline-none placeholder:text-mute focus:border-pri focus:ring-2 focus:ring-pri/25";
export const link = "cursor-pointer text-sm font-semibold text-pri disabled:opacity-50";

/** Runs one admin change, then reloads whatever shows it. */
export function useChange() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (change: () => Promise<unknown>) => change(),
    // Also after a failure: part of a list of topics may have been saved.
    onSettled: () =>
      Promise.all(
        ["admin", "subject", "progress", "questions"].map((key) =>
          queryClient.invalidateQueries({ queryKey: [key] }),
        ),
      ),
  });
}

export function Failed({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-2 text-sm font-medium text-warn">
      {error.message}
    </p>
  );
}

/** A title with Rename and Delete. */
export function Title({
  value,
  label,
  warning,
  maxLength,
  onRename,
  onDelete,
  children,
}: {
  value: string;
  /** what is being changed, for screen readers, e.g. "topic Limits" */
  label: string;
  /** asked before deleting */
  warning: string;
  maxLength: number;
  onRename: (name: string) => Promise<unknown>;
  onDelete: () => Promise<unknown>;
  children?: React.ReactNode;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const change = useChange();

  const save = (e: FormEvent) => {
    e.preventDefault();
    const name = draft?.trim();
    if (!name) return;
    change.mutate(() => onRename(name), { onSuccess: () => setDraft(null) });
  };

  return (
    <div>
      {draft === null ? (
        <div className="flex flex-wrap items-center gap-3">
          <span className="min-w-0 flex-1 break-words">{children ?? value}</span>
          <button
            type="button"
            aria-label={`Rename ${label}`}
            className={link}
            onClick={() => setDraft(value)}
          >
            Rename
          </button>
          <button
            type="button"
            aria-label={`Delete ${label}`}
            disabled={change.isPending}
            className={`${link} text-warn`}
            onClick={() => {
              if (window.confirm(warning)) change.mutate(onDelete);
            }}
          >
            Delete
          </button>
        </div>
      ) : (
        <form onSubmit={save} className="flex flex-wrap items-center gap-3">
          <input
            aria-label={`New name for ${label}`}
            autoFocus
            maxLength={maxLength}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={`${field} min-w-[160px] flex-1`}
          />
          <button type="submit" className={link} disabled={change.isPending}>
            Save
          </button>
          <button type="button" className={link} onClick={() => setDraft(null)}>
            Cancel
          </button>
        </form>
      )}
      <Failed error={change.error} />
    </div>
  );
}
