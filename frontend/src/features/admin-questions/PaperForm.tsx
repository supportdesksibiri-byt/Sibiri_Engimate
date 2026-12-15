import { useState, type FormEvent } from "react";
import { Button, Card, CardHeader } from "@/components/ui";
import { Failed, field, link, useChange } from "@/features/admin-syllabus/parts";
import type { Unit } from "@/features/syllabus/api";
import { adminQuestionsApi, type Session } from "./api";
import { blankRow, toQuestions, type Row } from "./paper";

const MAX = 100;

/** Typing in the questions of one paper. */
export function PaperForm({
  subjectId,
  year,
  session,
  units,
}: {
  subjectId: string;
  year: number | null;
  session: Session;
  units: Unit[];
}) {
  const [rows, setRows] = useState<Row[]>(() => [blankRow()]);
  const [problem, setProblem] = useState("");
  const [saved, setSaved] = useState("");
  const change = useChange();

  const edit = (id: number, patch: Partial<Row>) => {
    setRows((all) => all.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    setProblem("");
    setSaved("");
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaved("");
    if (year === null) return setProblem("Give the year of the paper.");
    const result = toQuestions(rows);
    if ("problem" in result) return setProblem(result.problem);
    setProblem("");
    change.mutate(async () => {
      const { added, skipped } = await adminQuestionsApi.addPaper({
        subjectId,
        year,
        session,
        questions: result.questions,
      });
      setRows([blankRow()]);
      setSaved(
        `Added ${added} ${added === 1 ? "question" : "questions"}.` +
          (skipped ? ` Skipped ${skipped} already saved.` : ""),
      );
    });
  };

  return (
    <Card>
      <CardHeader icon="plus" tone="brand" title="Add questions" />
      <form onSubmit={submit} noValidate>
        <ol className="divide-y divide-line">
          {rows.map((row, i) => (
            <li key={row.id} className="py-4">
              <textarea
                aria-label={`Question ${i + 1} text`}
                placeholder={`Question ${i + 1}`}
                rows={2}
                maxLength={4000}
                value={row.text}
                onChange={(e) => edit(row.id, { text: e.target.value })}
                className={field}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  aria-label={`Question ${i + 1} number`}
                  placeholder="No. e.g. 3(b)"
                  maxLength={12}
                  value={row.number}
                  onChange={(e) => edit(row.id, { number: e.target.value })}
                  className={`${field} max-w-[130px]`}
                />
                <input
                  aria-label={`Question ${i + 1} marks`}
                  placeholder="Marks"
                  type="number"
                  min={1}
                  max={100}
                  value={row.marks}
                  onChange={(e) => edit(row.id, { marks: e.target.value })}
                  className={`${field} max-w-[100px]`}
                />
                <select
                  aria-label={`Question ${i + 1} unit`}
                  value={row.unitId}
                  onChange={(e) => edit(row.id, { unitId: e.target.value })}
                  className={`${field} max-w-[260px] min-w-[140px] flex-1 cursor-pointer`}
                >
                  <option value="">No unit</option>
                  {units.map((u) => (
                    <option key={u._id} value={u._id}>
                      Unit {u.number}: {u.title}
                    </option>
                  ))}
                </select>
                {rows.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove question ${i + 1}`}
                    onClick={() => setRows((all) => all.filter((r) => r.id !== row.id))}
                    className={`${link} ml-auto text-warn`}
                  >
                    Remove
                  </button>
                )}
              </div>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={rows.length >= MAX}
            onClick={() => setRows((all) => [...all, blankRow()])}
            className={link}
          >
            + Add another question
          </button>
          <Button type="submit" loading={change.isPending}>
            Save questions
          </Button>
        </div>
        {problem && (
          <p role="alert" className="mt-2 text-sm font-medium text-warn">
            {problem}
          </p>
        )}
        <Failed error={change.error} />
        {saved && (
          <p role="status" className="mt-2 text-sm font-medium text-ok">
            {saved}
          </p>
        )}
      </form>
    </Card>
  );
}
