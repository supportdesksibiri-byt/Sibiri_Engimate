import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Button, Card, Input, Select, PageHeader } from "@/components/ui";
import { syllabusApi } from "@/features/syllabus/api";
import { usePageMeta } from "@/lib/usePageMeta";
import { adminQuestionsApi, type Session } from "./api";
import { PaperForm } from "./PaperForm";
import { SavedQuestions } from "./SavedQuestions";

/** The platform admin types previous year question papers here (F-27, F-81). */
export default function QuestionsAdminPage() {
  usePageMeta("Question papers - EngiMate", "Add previous year question papers.");
  const [pickedSubject, setSubject] = useState("");
  const [yearText, setYear] = useState(() => String(new Date().getFullYear() - 1));
  const [session, setSession] = useState<Session>("odd");
  const subjects = useQuery({
    queryKey: ["admin", "all-subjects"],
    queryFn: adminQuestionsApi.subjects,
  });
  const subjectId = pickedSubject || subjects.data?.[0]?._id || "";
  const tree = useQuery({
    queryKey: ["subject", subjectId],
    queryFn: () => syllabusApi.subject(subjectId),
    enabled: Boolean(subjectId),
  });
  const n = Number(yearText);
  const year = Number.isInteger(n) && n >= 2000 && n <= 2100 ? n : null;

  const body = () => {
    if (subjects.isError)
      return (
        <Card>
          <p role="alert" className="mb-3 font-medium text-warn">
            Could not load the subjects.
          </p>
          <Button onClick={() => void subjects.refetch()}>Try again</Button>
        </Card>
      );
    if (!subjects.data) return <p className="text-mute">Loading…</p>;
    if (subjects.data.length === 0)
      return (
        <Card>
          <p className="text-sm text-mute">
            There are no subjects yet.{" "}
            <Link to="/admin/syllabus" className="font-semibold text-pri">
              Add the syllabus
            </Link>{" "}
            first.
          </p>
        </Card>
      );
    return (
      <>
        <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
          <Select label="Subject" value={subjectId} onChange={(e) => setSubject(e.target.value)}>
            {subjects.data.map((s) => (
              <option key={s._id} value={s._id}>
                Sem {s.semester} · {s.name} ({s.code})
              </option>
            ))}
          </Select>
          <Input
            label="Year"
            type="number"
            min={2000}
            max={2100}
            value={yearText}
            error={year === null ? "Type a year, e.g. 2024" : undefined}
            onChange={(e) => setYear(e.target.value)}
          />
          <Select
            label="Exam"
            value={session}
            onChange={(e) => setSession(e.target.value as Session)}
          >
            <option value="odd">Odd (December)</option>
            <option value="even">Even (June)</option>
          </Select>
        </div>
        {/* The key empties the form for another subject, so questions are not saved in the wrong one. */}
        <PaperForm
          key={subjectId}
          subjectId={subjectId}
          year={year}
          session={session}
          units={tree.data?.units ?? []}
        />
        {year !== null && (
          <SavedQuestions
            key={`${subjectId}-${year}-${session}`}
            subjectId={subjectId}
            year={year}
            session={session}
            units={tree.data?.units ?? []}
          />
        )}
      </>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader
        icon="exam"
        title="Question papers"
        hint="Type in previous year questions."
        back={{ to: "/admin", label: "← Admin home" }}
      />
      {body()}
    </div>
  );
}
