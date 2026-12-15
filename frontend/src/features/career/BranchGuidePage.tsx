import { useState } from "react";
import { Card, CardHeader, Select, Tips } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { BRANCHES } from "./branches";

function Branch({ id, label }: { id: string; label: string }) {
  const [picked, setPicked] = useState(id);
  const branch = BRANCHES.find((b) => b.id === picked)!;
  return (
    <Card className="space-y-4">
      <Select label={label} value={picked} onChange={(e) => setPicked(e.target.value)}>
        {BRANCHES.map((b) => (
          <option key={b.id} value={b.id}>
            {b.name}
          </option>
        ))}
      </Select>
      <p className="text-sm">{branch.about}</p>
      <div>
        <h3 className="font-display font-semibold">You will study</h3>
        <Tips tips={branch.study} />
      </div>
      <div>
        <h3 className="font-display font-semibold">Common jobs</h3>
        <ul className="mt-2 flex flex-wrap gap-2">
          {branch.jobs.map((job) => (
            <li key={job} className="rounded-full bg-soft px-3 py-1 text-xs font-bold text-pri">
              {job}
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

/** "What is my branch?" and branch comparison (F-07, F-08). */
export default function BranchGuidePage() {
  usePageMeta("Branch guide - EngiMate", "Understand and compare branches.");
  return (
    <div className="mt-6 space-y-5">
      <Card>
        <CardHeader icon="compass" tone="brand" title="What is my branch?" />
        <p className="mt-2 text-sm text-mute">
          Pick two branches and compare them. This is general information; your university syllabus
          is the final word.
        </p>
      </Card>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Branch id="cse" label="Branch" />
        <Branch id="ece" label="Compare with" />
      </div>
    </div>
  );
}
