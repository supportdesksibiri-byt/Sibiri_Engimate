import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, cn, Input, Select, PageHeader, CardHeader } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { adminSyllabusApi as api, type Named } from "./api";
import { Failed, field, Title, useChange } from "./parts";
import { SubjectEditor } from "./SubjectEditor";
import { DetailsForm } from "./DetailsForm";

const SEMESTERS = Array.from({ length: 10 }, (_, i) => i + 1);

function AddRegulation({ universityId }: { universityId: string }) {
  const [name, setName] = useState("");
  const [effective, setEffective] = useState("");
  const change = useChange();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    change.mutate(() => api.addRegulation(universityId, name.trim(), effective || undefined), {
      onSuccess: () => {
        setName("");
        setEffective("");
      },
    });
  };
  return (
    <form onSubmit={submit}>
      <div className="flex flex-wrap gap-2">
        <input
          aria-label="New regulation name"
          placeholder="New regulation, e.g. 2024 regulation"
          maxLength={80}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={`${field} max-w-sm flex-1`}
        />
        <input
          aria-label="Effective from (optional)"
          type="date"
          value={effective}
          onChange={(event) => setEffective(event.target.value)}
          className={field}
          style={{ width: "11rem" }}
        />
        <Button type="submit" variant="outline" loading={change.isPending}>
          Add regulation
        </Button>
      </div>
      <Failed error={change.error} />
    </form>
  );
}

function AddSubject({
  regulationId,
  semester,
  branchId,
  branches,
  onAdded,
}: {
  regulationId: string;
  semester: number;
  branchId: string;
  branches: Named[];
  onAdded: (id: string) => void;
}) {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [credits, setCredits] = useState("");
  const [type, setType] = useState<"theory" | "lab">("theory");
  const [shared, setShared] = useState(false);
  const [missing, setMissing] = useState(false);
  const change = useChange();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) return setMissing(true);
    setMissing(false);
    change.mutate(async () => {
      const subject = await api.addSubject({
        regulationId,
        semester,
        code: code.trim(),
        name: name.trim(),
        ...(credits && { credits: Number(credits) }),
        type,
        branchIds: shared ? branches.map((b) => b._id) : [branchId],
      });
      setCode("");
      setName("");
      setCredits("");
      setShared(false);
      onAdded(subject._id);
    });
  };

  return (
    <Card>
      <CardHeader icon="plus" tone="brand" title="Add a subject" />
      <form onSubmit={submit} noValidate className="mt-3 space-y-3">
        <Input
          label="Subject name"
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <Input
          label="Subject code"
          maxLength={20}
          placeholder="e.g. BS-M101"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Credits"
            type="number"
            min={0}
            max={20}
            step={0.5}
            value={credits}
            onChange={(e) => setCredits(e.target.value)}
          />
          <Select
            label="Type"
            value={type}
            onChange={(e) => setType(e.target.value as "theory" | "lab")}
          >
            <option value="theory">Theory</option>
            <option value="lab">Lab</option>
          </Select>
        </div>
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={shared}
            onChange={(e) => setShared(e.target.checked)}
            className="mt-0.5 size-4 accent-[var(--pri)]"
          />
          This subject is the same for all branches (common first-year subject)
        </label>
        <Button type="submit" loading={change.isPending}>
          Add subject
        </Button>
        {missing && (
          <p role="alert" className="text-sm font-medium text-warn">
            Type the subject name and code.
          </p>
        )}
        <Failed error={change.error} />
      </form>
    </Card>
  );
}

/** The platform admin types in the syllabus here (F-81). */
export default function SyllabusAdminPage() {
  usePageMeta("Manage syllabus - EngiMate", "Add subjects, units and topics.");
  const [pickedUniversity, setUniversity] = useState("");
  const [pickedRegulation, setRegulation] = useState("");
  const [pickedBranch, setBranch] = useState("");
  const [semester, setSemester] = useState(1);
  const [pickedSubject, setSubject] = useState("");

  const universities = useQuery({ queryKey: ["admin", "universities"], queryFn: api.universities });
  const branches = useQuery({ queryKey: ["admin", "branches"], queryFn: api.branches });
  const universityId = pickedUniversity || universities.data?.[0]?._id || "";
  const regulations = useQuery({
    queryKey: ["admin", "regulations", universityId],
    queryFn: () => api.regulations(universityId),
    enabled: Boolean(universityId),
  });
  // Fall back to the first choice until the admin picks one.
  const regulationId =
    regulations.data?.find((r) => r._id === pickedRegulation)?._id ??
    regulations.data?.[0]?._id ??
    "";
  const regulation = regulations.data?.find((entry) => entry._id === regulationId);
  const branchId = pickedBranch || branches.data?.[0]?._id || "";
  const subjects = useQuery({
    queryKey: ["admin", "subjects", regulationId, branchId, semester],
    queryFn: () => api.subjects(regulationId, branchId, semester),
    enabled: Boolean(regulationId && branchId),
  });
  const subjectId =
    subjects.data?.find((s) => s._id === pickedSubject)?._id ?? subjects.data?.[0]?._id;

  const queries = [universities, branches, regulations, subjects];
  if (queries.some((q) => q.isError))
    return (
      <Card>
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load the syllabus.
        </p>
        <Button onClick={() => queries.forEach((q) => void q.refetch())}>Try again</Button>
      </Card>
    );
  if (!universities.data || !branches.data) return <p className="text-mute">Loading…</p>;

  return (
    <div className="space-y-4">
      <PageHeader
        icon="book"
        title="Manage syllabus"
        hint="Regulations, subjects, units and topics."
        back={{ to: "/admin", label: "← Admin home" }}
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Select
          label="University"
          value={universityId}
          onChange={(e) => setUniversity(e.target.value)}
        >
          {universities.data.map((u) => (
            <option key={u._id} value={u._id}>
              {u.name}
            </option>
          ))}
        </Select>
        <Select
          label="Regulation"
          value={regulationId}
          onChange={(e) => setRegulation(e.target.value)}
        >
          {!regulations.data?.length && <option value="">None yet</option>}
          {regulations.data?.map((r) => (
            <option key={r._id} value={r._id}>
              {r.name}
            </option>
          ))}
        </Select>
        <Select label="Branch" value={branchId} onChange={(e) => setBranch(e.target.value)}>
          {branches.data.map((b) => (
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
      {universityId && <AddRegulation key={universityId} universityId={universityId} />}
      {regulation && (
        <Card key={regulation._id}>
          <Title
            value={regulation.name}
            label={`regulation ${regulation.name}`}
            warning={`Delete regulation ${regulation.name}?`}
            maxLength={80}
            onRename={(name) => api.rename("regulations", regulation._id, name)}
            onDelete={() => api.remove("regulations", regulation._id)}
          />
          <DetailsForm
            key={regulation._id}
            label="Edit regulation date"
            update={(fields) =>
              api.update("regulations", regulation._id, { effectiveFrom: fields.get("date") })
            }
          >
            <Input
              name="date"
              label="Effective from"
              type="date"
              required
              defaultValue={regulation.effectiveFrom?.slice(0, 10)}
            />
          </DetailsForm>
        </Card>
      )}

      {!regulationId ? (
        regulations.data && (
          <Card>
            <p className="text-sm text-mute">
              Start by adding a regulation above. It is the syllabus version your university
              follows.
            </p>
          </Card>
        )
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[320px_1fr]">
          <div className="space-y-4">
            <nav aria-label="Subjects" className="space-y-2">
              {subjects.data?.length === 0 && (
                <p className="text-sm text-mute">No subjects for this branch and semester yet.</p>
              )}
              {subjects.data?.map((s) => (
                <button
                  key={s._id}
                  type="button"
                  aria-current={s._id === subjectId || undefined}
                  onClick={() => setSubject(s._id)}
                  className={cn(
                    "block w-full cursor-pointer rounded-2xl border p-3 text-left text-sm",
                    s._id === subjectId ? "border-pri bg-soft" : "border-line hover:bg-soft",
                  )}
                >
                  <span className="block font-semibold">{s.name}</span>
                  <span className="text-mute">{s.code}</span>
                </button>
              ))}
            </nav>
            <AddSubject
              regulationId={regulationId}
              semester={semester}
              branchId={branchId}
              branches={branches.data}
              onAdded={setSubject}
            />
          </div>
          {subjectId && (
            <SubjectEditor
              key={subjectId}
              id={subjectId}
              semester={semester}
              knownBranches={branches.data}
            />
          )}
        </div>
      )}
    </div>
  );
}
