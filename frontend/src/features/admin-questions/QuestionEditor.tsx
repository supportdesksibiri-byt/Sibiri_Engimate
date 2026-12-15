import { useState, type FormEvent } from "react";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { Failed, useChange } from "@/features/admin-syllabus/parts";
import type { Question } from "@/features/exams/api";
import type { Unit } from "@/features/syllabus/api";
import { adminQuestionsApi, type Session } from "./api";

export function QuestionEditor({
  question,
  units,
  onClose,
}: {
  question: Question;
  units: Unit[];
  onClose: () => void;
}) {
  const [unitId, setUnit] = useState(question.unitId ?? "");
  const [topicId, setTopic] = useState(question.topicId ?? "");
  const topics = units
    .filter((unit) => !unitId || unit._id === unitId)
    .flatMap((unit) => unit.topics);
  const change = useChange();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const text = String(values.get("text") ?? "").trim();
    change.mutate(
      () =>
        adminQuestionsApi.update(question._id, {
          text,
          marks: Number(values.get("marks")),
          number: String(values.get("number") ?? "").trim(),
          year: Number(values.get("year")),
          session: values.get("session") as Session,
          ...(unitId && unitId !== question.unitId ? { unitId } : {}),
          ...(topicId && topicId !== question.topicId ? { topicId } : {}),
        }),
      { onSuccess: onClose },
    );
  }

  return (
    <form onSubmit={submit} className="w-full">
      <fieldset disabled={change.isPending} className="space-y-3">
        <Textarea
          name="text"
          label="Question text"
          defaultValue={question.text}
          required
          minLength={5}
          maxLength={4000}
          rows={3}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            name="number"
            label="Question number"
            defaultValue={question.number}
            maxLength={12}
          />
          <Input
            name="marks"
            label="Marks"
            type="number"
            defaultValue={question.marks}
            min={1}
            max={100}
            step={1}
            required
          />
          <Input
            name="year"
            label="Paper year"
            type="number"
            defaultValue={question.year}
            min={2000}
            max={2100}
            step={1}
            required
          />
          <Select name="session" label="Exam session" defaultValue={question.session}>
            <option value="odd">Odd (December)</option>
            <option value="even">Even (June)</option>
          </Select>
          {units.length > 0 && (
            <>
              <Select
                label="Unit"
                value={unitId}
                onChange={(event) => {
                  const next = event.target.value;
                  setUnit(next);
                  if (
                    next &&
                    !units
                      .find((unit) => unit._id === next)
                      ?.topics.some((topic) => topic._id === topicId)
                  )
                    setTopic("");
                }}
              >
                <option value="" disabled={Boolean(question.unitId)}>
                  No unit
                </option>
                {question.unitId && !units.some((unit) => unit._id === question.unitId) && (
                  <option value={question.unitId}>Current unit</option>
                )}
                {units.map((unit) => (
                  <option
                    key={unit._id}
                    value={unit._id}
                  >{`Unit ${unit.number}: ${unit.title}`}</option>
                ))}
              </Select>
              <Select
                label="Topic"
                value={topicId}
                required={Boolean(question.topicId && unitId !== question.unitId)}
                onChange={(event) => setTopic(event.target.value)}
              >
                <option value="" disabled={Boolean(question.topicId)}>
                  {question.topicId ? "Choose a topic" : "No topic"}
                </option>
                {topicId &&
                  topicId === question.topicId &&
                  !topics.some((topic) => topic._id === topicId) && (
                    <option value={topicId}>Current topic</option>
                  )}
                {topics.map((topic) => (
                  <option key={topic._id} value={topic._id}>
                    {topic.title}
                  </option>
                ))}
              </Select>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={change.isPending}>
            Save question
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </fieldset>
      <Failed error={change.error} />
    </form>
  );
}
