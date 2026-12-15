import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, CardHeader, cn, Select } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { usePageMeta } from "@/lib/usePageMeta";
import { gradesApi } from "./api";
import { Calculator } from "./Calculator";
import { GradeRing } from "./GradeRing";

const SEMESTERS = Array.from({ length: 10 }, (_, i) => i + 1);

/** SGPA / CGPA calculator (F-32). */
export default function GradesPage() {
  usePageMeta("SGPA and CGPA - EngiMate", "Calculate and save your semester results.");
  const { user } = useAuth();
  const [semester, setSemester] = useState(user?.semester ?? 1);
  // Changing this empties the form after its saved result is deleted.
  const [resets, setResets] = useState(0);
  const queryClient = useQueryClient();
  const scale = useQuery({ queryKey: ["grades", "scale"], queryFn: gradesApi.scale });
  const results = useQuery({ queryKey: ["grades", "results"], queryFn: gradesApi.results });
  const remove = useMutation({
    mutationFn: gradesApi.remove,
    onSuccess: async (_data, removed) => {
      await queryClient.invalidateQueries({ queryKey: ["grades", "results"] });
      if (removed === semester) setResets((n) => n + 1);
    },
  });

  if (scale.isError || results.isError)
    return (
      <Card className="mt-6">
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load your results.
        </p>
        <Button
          onClick={() => {
            void scale.refetch();
            void results.refetch();
          }}
        >
          Try again
        </Button>
      </Card>
    );
  if (!scale.data || !results.data) return <p className="mt-6 text-mute">Loading your results…</p>;

  const { cgpa, credits, semesters } = results.data;

  return (
    <div className="mt-6 grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <Card>
        <div className="mb-4">
          <CardHeader icon="chart" tone="brand" title="SGPA calculator" />
        </div>
        <Select
          label="Semester"
          value={semester}
          onChange={(e) => setSemester(Number(e.target.value))}
        >
          {SEMESTERS.map((n) => (
            <option key={n} value={n}>
              Semester {n}
            </option>
          ))}
        </Select>
        <Calculator
          key={`${semester}-${resets}`}
          semester={semester}
          saved={semesters.find((s) => s.semester === semester)?.entries}
          scale={scale.data}
        />
      </Card>

      <Card>
        <CardHeader icon="rocket" tone="amber" title="Your CGPA" />
        {semesters.length === 0 ? (
          <p className="mt-2 text-sm text-mute">Save a semester and your CGPA appears here.</p>
        ) : (
          <>
            <div className="mt-4 flex flex-col items-center rounded-2xl bg-soft p-4">
              <GradeRing value={cgpa} size={132} />
              <p className="mt-2 text-sm text-mute">over {credits} credits</p>
            </div>
            <ul className="mt-4 space-y-2.5">
              {semesters.map((s) => (
                <li
                  key={s.semester}
                  className={cn(
                    "rounded-2xl border p-3 text-sm",
                    s.semester === semester ? "border-pri" : "border-line",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <span className="flex-1 font-semibold">Semester {s.semester}</span>
                    <span>
                      SGPA <b>{s.sgpa.toFixed(2)}</b>
                    </span>
                    <button
                      type="button"
                      aria-label={`Edit semester ${s.semester}`}
                      onClick={() => setSemester(s.semester)}
                      className="cursor-pointer font-semibold text-pri"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete semester ${s.semester}`}
                      disabled={remove.isPending}
                      onClick={() => {
                        if (window.confirm(`Delete the result for semester ${s.semester}?`))
                          remove.mutate(s.semester);
                      }}
                      className="cursor-pointer font-semibold text-warn disabled:opacity-60"
                    >
                      Delete
                    </button>
                  </div>
                  <div
                    aria-hidden="true"
                    className="mt-2 h-1.5 overflow-hidden rounded-full bg-soft"
                  >
                    <div
                      className="h-full rounded-full bg-brand"
                      style={{ width: `${s.sgpa * 10}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
        {remove.isError && (
          <p role="alert" className="mt-2 text-sm font-medium text-warn">
            Could not delete. {remove.error.message}
          </p>
        )}
      </Card>
    </div>
  );
}
