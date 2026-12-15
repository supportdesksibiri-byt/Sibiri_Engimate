import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/components/brand/Icon";
import { Button } from "@/components/ui";
import { gradesApi, type Entry, type Scale } from "./api";
import { GradeRing } from "./GradeRing";
import { previewSgpa, toEntries, type Row } from "./sgpa";

const field =
  "w-full rounded-xl border border-line bg-bg2 px-3 py-2 text-[15px] text-ink outline-none placeholder:text-mute focus:border-pri focus:ring-2 focus:ring-pri/25";

let nextId = 0;
const blank = (): Row => ({ id: ++nextId, name: "", credits: "", grade: "" });

/** The subjects of one semester: the SGPA updates while typing. */
export function Calculator({
  semester,
  saved,
  scale,
}: {
  semester: number;
  saved?: Entry[];
  scale: Scale;
}) {
  const [rows, setRows] = useState<Row[]>(
    () =>
      saved?.map((e) => ({ ...e, id: ++nextId, credits: String(e.credits) })) ?? [
        blank(),
        blank(),
        blank(),
      ],
  );
  const [problem, setProblem] = useState("");
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: gradesApi.save,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["grades", "results"] }),
  });
  const calculate = useMutation({ mutationFn: (entries: Entry[]) => gradesApi.calculate(entries) });
  const preview = calculate.data ?? previewSgpa(rows, scale);
  const busy = save.isPending || calculate.isPending;
  // Best grade first.
  const grades = Object.entries(scale).sort((a, b) => b[1] - a[1]);

  const change = (id: number, patch: Partial<Row>) => {
    setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setProblem("");
    save.reset();
    calculate.reset();
  };

  function entriesToUse() {
    const result = toEntries(rows);
    if ("problem" in result) {
      setProblem(result.problem);
      return null;
    }
    setProblem("");
    return result.entries;
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const entries = entriesToUse();
    if (entries) {
      calculate.reset();
      save.mutate({ semester, entries });
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-4">
      <fieldset disabled={busy}>
        <ul className="space-y-2">
          {rows.map((row, i) => (
            <li
              key={row.id}
              className="grid grid-cols-[1fr_1fr_auto] gap-2 sm:grid-cols-[1fr_90px_110px_auto]"
            >
              <input
                aria-label={`Subject ${i + 1} name`}
                placeholder="Subject name"
                maxLength={120}
                value={row.name}
                onChange={(e) => change(row.id, { name: e.target.value })}
                className={`${field} col-span-3 sm:col-span-1`}
              />
              <input
                aria-label={`Subject ${i + 1} credits`}
                placeholder="Credits"
                type="number"
                inputMode="decimal"
                min={0.5}
                max={20}
                step={0.5}
                value={row.credits}
                onChange={(e) => change(row.id, { credits: e.target.value })}
                className={field}
              />
              <select
                aria-label={`Subject ${i + 1} grade`}
                value={row.grade}
                onChange={(e) => change(row.id, { grade: e.target.value })}
                className={`${field} cursor-pointer`}
              >
                <option value="">Grade</option>
                {grades.map(([grade, points]) => (
                  <option key={grade} value={grade}>
                    {grade} ({points})
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label={`Remove subject ${i + 1}`}
                disabled={rows.length === 1}
                onClick={() => {
                  setRows((all) => all.filter((r) => r.id !== row.id));
                  save.reset();
                  calculate.reset();
                  setProblem("");
                }}
                className="cursor-pointer rounded-xl px-2 text-mute hover:bg-soft disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Icon name="close" size={16} />
              </button>
            </li>
          ))}
        </ul>
        <button
          type="button"
          disabled={rows.length >= 20}
          onClick={() => {
            setRows((all) => [...all, blank()]);
            setProblem("");
          }}
          className="mt-3 flex cursor-pointer items-center gap-1.5 text-sm font-semibold text-pri disabled:opacity-40"
        >
          <Icon name="plus" size={16} /> Add subject
        </button>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-soft p-4">
          <p aria-live="polite" className="flex items-center gap-4">
            <GradeRing value={preview?.sgpa} />
            <span>
              <span className="block font-display font-bold">SGPA</span>
              <span className="text-sm text-mute">
                {preview ? `${preview.credits} credits` : "Fill in your subjects"}
              </span>
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              loading={calculate.isPending}
              onClick={() => {
                const entries = entriesToUse();
                if (entries) {
                  save.reset();
                  calculate.mutate(entries);
                }
              }}
            >
              Check SGPA
            </Button>
            <Button type="submit" loading={save.isPending}>
              Save semester {semester}
            </Button>
          </div>
        </div>
        {(problem || save.isError || calculate.isError) && (
          <p role="alert" className="mt-2 text-sm font-medium text-warn">
            {problem ||
              (save.isError ? `Could not save. ${save.error.message}` : calculate.error?.message)}
          </p>
        )}
        {save.isSuccess && (
          <p role="status" className="mt-2 text-sm font-medium text-ok">
            Semester {semester} saved.
          </p>
        )}
        {calculate.isSuccess && (
          <p role="status" className="mt-2 text-sm font-medium text-ok">
            SGPA checked without saving.
          </p>
        )}
      </fieldset>
    </form>
  );
}
