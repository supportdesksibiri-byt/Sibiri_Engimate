import { useState } from "react";
import { Card, ProgressRing } from "@/components/ui";
import { Pills, useSaved } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";

const TRACKS = [
  {
    id: "software",
    label: "Software",
    steps: [
      "Write simple C or Python programs",
      "Learn Git",
      "Solve 50 array problems",
      "Build one small website",
      "Learn basic SQL",
    ],
  },
  {
    id: "electronics",
    label: "Electronics",
    steps: [
      "Read circuit diagrams",
      "Use a multimeter and oscilloscope",
      "Build an LED circuit on a breadboard",
      "Try Arduino",
      "Simulate a circuit",
    ],
  },
  {
    id: "core",
    label: "Mechanical and Civil",
    steps: [
      "Draw in 2D with CAD",
      "Make a 3D model",
      "Learn spreadsheets well",
      "Visit a workshop or site",
      "Write a short project report",
    ],
  },
] as const;

/** Starter skills by branch (F-55). Ticks are kept in this browser. */
export default function SkillsPage() {
  usePageMeta("Skill tracks - EngiMate", "First skills to learn for your branch.");
  const [id, setId] = useState<(typeof TRACKS)[number]["id"]>("software");
  const [done, setDone] = useSaved<string[]>("em_skills", []);
  const track = TRACKS.find((t) => t.id === id)!;
  const count = track.steps.filter((s) => done.includes(s)).length;

  return (
    <div className="mt-6 space-y-5">
      <Pills label="Track" options={TRACKS} value={id} onChange={setId} />
      <Card className="flex items-center gap-4">
        <ProgressRing percent={Math.round((count / track.steps.length) * 100)} />
        <p className="text-sm text-mute">
          {count} of {track.steps.length} skills ticked in the {track.label} track.
        </p>
      </Card>
      <ol className="space-y-3">
        {track.steps.map((step) => (
          <li key={step}>
            <Card className="p-4">
              <label className="flex cursor-pointer items-center gap-4">
                <input
                  type="checkbox"
                  className="size-5 shrink-0"
                  checked={done.includes(step)}
                  onChange={(e) =>
                    setDone(e.target.checked ? [...done, step] : done.filter((s) => s !== step))
                  }
                />
                <span className="font-semibold">{step}</span>
              </label>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}
