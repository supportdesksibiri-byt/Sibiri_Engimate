import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, Input, Select } from "@/components/ui";
import { syllabusApi, type Unit } from "@/features/syllabus/api";
import { adminSyllabusApi as api, type Named } from "./api";
import { Failed, field, Title, useChange } from "./parts";
import { DetailsForm } from "./DetailsForm";

function AddTopics({ unit }: { unit: Unit }) {
  const [text, setText] = useState("");
  const change = useChange();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const titles = text
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);
    if (!titles.length) return;
    change.mutate(
      async () => {
        for (const [i, title] of titles.entries()) {
          await api.addTopic(unit._id, title, unit.topics.length + i);
          // Keep only what is still to be saved, so a retry does not add duplicates.
          setText(titles.slice(i + 1).join("\n"));
        }
      },
      { onSuccess: () => setText("") },
    );
  };

  return (
    <form onSubmit={submit} className="mt-2">
      <textarea
        aria-label={`New topics for unit ${unit.number}`}
        placeholder="New topics, one on each line"
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className={field}
      />
      <Button type="submit" variant="outline" loading={change.isPending} className="mt-2">
        Add topics
      </Button>
      <Failed error={change.error} />
    </form>
  );
}

function AddUnit({ subjectId, number }: { subjectId: string; number: number }) {
  const [title, setTitle] = useState("");
  const change = useChange();

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    change.mutate(() => api.addUnit(subjectId, number, title.trim()), {
      onSuccess: () => setTitle(""),
    });
  };

  return (
    <form onSubmit={submit} className="mt-6 border-t border-line pt-4">
      <div className="flex flex-wrap gap-2">
        <input
          aria-label={`Title of unit ${number}`}
          placeholder={`Title of unit ${number}`}
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={`${field} min-w-[200px] flex-1`}
        />
        <Button type="submit" loading={change.isPending}>
          Add unit
        </Button>
      </div>
      <Failed error={change.error} />
    </form>
  );
}

/** The units and topics of one subject. */
export function SubjectEditor({
  id,
  semester,
  knownBranches,
}: {
  id: string;
  semester: number;
  knownBranches: Named[];
}) {
  const tree = useQuery({ queryKey: ["subject", id], queryFn: () => syllabusApi.subject(id) });

  if (tree.isError)
    return (
      <Card>
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load this subject.
        </p>
        <Button onClick={() => void tree.refetch()}>Try again</Button>
      </Card>
    );
  if (!tree.data) return <p className="text-mute">Loading the subject…</p>;

  const subject = tree.data;
  const { name, units } = subject;
  const allTopics = units.flatMap((unit) => unit.topics);

  return (
    <Card>
      <div className="font-display text-xl font-bold">
        <Title
          value={name}
          label={`subject ${name}`}
          warning={`Delete ${name} with all its units, topics, questions and student progress?`}
          maxLength={120}
          onRename={(n) => api.rename("subjects", id, n)}
          onDelete={() => api.remove("subjects", id)}
        />
      </div>
      <DetailsForm
        label="Edit subject details"
        update={(fields) => {
          const branchIds = fields.getAll("branch");
          if (!branchIds.length) return Promise.reject(new Error("Choose at least one branch."));
          const credits = fields.get("credits");
          return api.update("subjects", id, {
            code: String(fields.get("code")).trim(),
            semester: Number(fields.get("semester")),
            type: fields.get("type"),
            branchIds,
            ...(credits ? { credits: Number(credits) } : {}),
          });
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Input name="code" label="Code" required maxLength={20} defaultValue={subject.code} />
          <Input
            name="semester"
            label="Subject semester"
            type="number"
            min={1}
            max={10}
            step={1}
            required
            defaultValue={subject.semester ?? semester}
          />
          <Input
            name="credits"
            label="Subject credits"
            type="number"
            min={0}
            max={20}
            step="any"
            defaultValue={subject.credits}
          />
          <Select name="type" label="Subject type" defaultValue={subject.type ?? "theory"}>
            <option value="theory">Theory</option>
            <option value="lab">Lab</option>
          </Select>
        </div>
        <fieldset className="max-h-40 space-y-2 overflow-y-auto rounded border border-line p-2">
          <legend className="px-1 text-sm font-semibold">Branches</legend>
          {knownBranches.map((branch) => (
            <label key={branch._id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name="branch"
                value={branch._id}
                defaultChecked={subject.branchIds?.includes(branch._id)}
                className="accent-btn"
              />
              {branch.name}
            </label>
          ))}
        </fieldset>
      </DetailsForm>
      {units.map((unit) => (
        <section key={unit._id} className="mt-6">
          <div className="font-display font-semibold">
            <Title
              value={unit.title}
              label={`unit ${unit.number}`}
              warning={`Delete unit ${unit.number} and its topics?`}
              maxLength={160}
              onRename={(n) => api.rename("units", unit._id, n)}
              onDelete={() => api.remove("units", unit._id)}
            >
              Unit {unit.number}: {unit.title}
            </Title>
          </div>
          <DetailsForm
            label={`Edit unit ${unit.number} details`}
            update={(fields) => {
              const hours = fields.get("hours");
              return api.update("units", unit._id, {
                number: Number(fields.get("number")),
                ...(hours ? { hours: Number(hours) } : {}),
              });
            }}
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                name="number"
                label="Unit number"
                type="number"
                min={1}
                max={30}
                step={1}
                required
                defaultValue={unit.number}
              />
              <Input
                name="hours"
                label="Teaching hours"
                type="number"
                min={0}
                max={200}
                step="any"
                defaultValue={unit.hours}
              />
            </div>
          </DetailsForm>
          <ul className="mt-1 divide-y divide-line">
            {unit.topics.map((topic) => (
              <li key={topic._id} className="py-2 text-sm">
                <Title
                  value={topic.title}
                  label={`topic ${topic.title}`}
                  warning={`Delete the topic "${topic.title}"?`}
                  maxLength={200}
                  onRename={(n) => api.rename("topics", topic._id, n)}
                  onDelete={() => api.remove("topics", topic._id)}
                />
                <DetailsForm
                  label={`Edit details for ${topic.title}`}
                  update={(fields) => {
                    const otherPrerequisites = (topic.prerequisiteTopicIds ?? []).filter(
                      (prerequisite) => !allTopics.some((entry) => entry._id === prerequisite),
                    );
                    const prerequisiteTopicIds = [
                      ...otherPrerequisites,
                      ...fields.getAll("prerequisite").map(String),
                    ];
                    if (prerequisiteTopicIds.length > 20)
                      return Promise.reject(new Error("Choose up to 20 prerequisite topics."));
                    return api.update("topics", topic._id, {
                      order: Number(fields.get("order")),
                      isBridge: fields.has("bridge"),
                      prerequisiteTopicIds,
                    });
                  }}
                >
                  <Input
                    name="order"
                    label="Topic order"
                    type="number"
                    min={0}
                    max={1000}
                    step={1}
                    required
                    defaultValue={topic.order ?? 0}
                  />
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name="bridge"
                      defaultChecked={topic.isBridge}
                      className="accent-btn"
                    />
                    Bridge topic
                  </label>
                  {allTopics.length > 1 && (
                    <fieldset className="max-h-36 space-y-2 overflow-y-auto rounded border border-line p-2">
                      <legend className="px-1 text-sm font-semibold">
                        Prerequisites in this subject
                      </legend>
                      {allTopics
                        .filter((entry) => entry._id !== topic._id)
                        .map((entry) => (
                          <label key={entry._id} className="flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              name="prerequisite"
                              value={entry._id}
                              defaultChecked={topic.prerequisiteTopicIds?.includes(entry._id)}
                              className="accent-btn"
                            />
                            {entry.title}
                          </label>
                        ))}
                    </fieldset>
                  )}
                </DetailsForm>
              </li>
            ))}
          </ul>
          <AddTopics unit={unit} />
        </section>
      ))}
      <AddUnit subjectId={id} number={Math.max(0, ...units.map((u) => u.number)) + 1} />
    </Card>
  );
}
