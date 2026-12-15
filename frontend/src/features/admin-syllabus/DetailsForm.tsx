import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui";
import { Failed, useChange } from "./parts";

export function DetailsForm({
  label,
  update,
  children,
}: {
  label: string;
  update: (fields: FormData) => Promise<unknown>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const change = useChange();

  function close() {
    setOpen(false);
    change.reset();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    change.mutate(() => update(values), { onSuccess: close });
  }

  if (!open)
    return (
      <button
        type="button"
        className="mt-1 cursor-pointer text-left text-xs font-semibold text-mute underline-offset-2 hover:text-pri hover:underline"
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
    );
  return (
    <form onSubmit={submit} className="mt-3 rounded-xl border border-line p-3">
      <fieldset disabled={change.isPending} className="space-y-3">
        <legend className="px-1 text-sm font-semibold">{label}</legend>
        {children}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={change.isPending}>
            Save details
          </Button>
          <Button variant="outline" onClick={close}>
            Cancel
          </Button>
        </div>
      </fieldset>
      <Failed error={change.error} />
    </form>
  );
}
