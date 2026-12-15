import { useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Card, Select } from "@/components/ui";
import { dashboardApi } from "@/features/dashboard/api";

/** Shows a subject list and renders the tool for the chosen one. */
export function SubjectPicker({ children }: { children: (subjectId: string) => ReactNode }) {
  const progress = useQuery({ queryKey: ["progress"], queryFn: dashboardApi.progress });
  const [picked, setPicked] = useState("");

  if (progress.isError)
    return (
      <p role="alert" className="text-sm font-semibold text-warn">
        Could not load your subjects.
      </p>
    );
  if (!progress.data) return <p className="text-sm text-mute">Loading your subjects…</p>;
  const subjects = progress.data.subjects;
  if (subjects.length === 0)
    return (
      <Card className="border-dashed text-center">
        <p className="text-sm text-mute">
          No subjects yet. Choose your branch and semester in{" "}
          <Link to="/student/setup" className="font-semibold text-pri">
            setup
          </Link>
          .
        </p>
      </Card>
    );

  const id = picked || subjects[0]!._id;
  return (
    <div className="space-y-5">
      <Select label="Subject" value={id} onChange={(e) => setPicked(e.target.value)}>
        {subjects.map((s) => (
          <option key={s._id} value={s._id}>
            {s.name}
          </option>
        ))}
      </Select>
      <div key={id}>{children(id)}</div>
    </div>
  );
}
