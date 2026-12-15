import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, cn, Select, PageHeader } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { QuestionList } from "@/features/exams/QuestionList";
import { usePageMeta } from "@/lib/usePageMeta";
import { teacherApi } from "./api";
import { SubjectOutline } from "./SubjectOutline";

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];
const VIEWS = [
  { id: "syllabus", label: "Syllabus" },
  { id: "questions", label: "Previous year questions" },
] as const;

/** A teacher's home: their account, and the syllabus and question papers to look up. */
export default function TeacherDashboard() {
  usePageMeta("Teacher - EngiMate", "Syllabus and question papers.");
  const { user } = useAuth();
  const [pickedBranch, setBranch] = useState("");
  const [semester, setSemester] = useState(1);
  const [pickedSubject, setSubject] = useState("");
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("syllabus");

  const branches = useQuery({ queryKey: ["teacher", "branches"], queryFn: teacherApi.branches });
  const branchId = pickedBranch || branches.data?.[0]?._id || "";
  const subjects = useQuery({
    queryKey: ["teacher", "subjects", branchId, semester],
    queryFn: () => teacherApi.subjects(branchId, semester),
    enabled: Boolean(branchId),
  });
  const subjectId =
    subjects.data?.find((s) => s._id === pickedSubject)?._id ?? subjects.data?.[0]?._id;

  const browser = () => {
    if (branches.isError || subjects.isError)
      return (
        <Card>
          <p role="alert" className="mb-3 font-medium text-warn">
            Could not load the subjects.
          </p>
          <Button
            onClick={() => {
              void branches.refetch();
              void subjects.refetch();
            }}
          >
            Try again
          </Button>
        </Card>
      );
    if (!subjects.data) return <p className="text-mute">Loading…</p>;
    if (!subjectId)
      return (
        <Card>
          <p className="text-sm text-mute">
            No subjects have been added for this branch and semester yet.
          </p>
        </Card>
      );
    return (
      <>
        <Select label="Subject" value={subjectId} onChange={(e) => setSubject(e.target.value)}>
          {subjects.data.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name} ({s.code})
            </option>
          ))}
        </Select>
        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              aria-pressed={view === v.id}
              onClick={() => setView(v.id)}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                view === v.id
                  ? "border-transparent bg-brand text-white"
                  : "border-line text-mute hover:bg-soft",
              )}
            >
              {v.label}
            </button>
          ))}
        </div>
        {view === "syllabus" ? (
          <SubjectOutline key={subjectId} id={subjectId} />
        ) : (
          // The AI chat belongs to the student portal, so the link to it is left out.
          <QuestionList key={subjectId} subjectId={subjectId} askAi={false} />
        )}
      </>
    );
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <PageHeader icon="users" title={<>Welcome, {user?.name}</>} hint={user?.email} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Select label="Branch" value={branchId} onChange={(e) => setBranch(e.target.value)}>
          {branches.data?.map((b) => (
            <option key={b._id} value={b._id}>
              {b.name}
            </option>
          ))}
        </Select>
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
      </div>
      {browser()}
    </div>
  );
}
