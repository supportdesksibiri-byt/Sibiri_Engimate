import { useEffect, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { Button, Card, CardHeader, IconTile, Input, Select } from "@/components/ui";
import { syllabusApi, type Unit } from "@/features/syllabus/api";
import { examsApi, PAGE_SIZE, type Question, type Search } from "./api";

/** Waits until typing stops, so each key press does not call the server. */
function useSettled(value: string, ms = 400) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return settled;
}

function Item({ question, unit, askAi }: { question: Question; unit?: Unit; askAi: boolean }) {
  return (
    <li>
      <Card className="flex gap-4 p-4 transition hover:border-pri hover:shadow-[0_14px_32px_var(--glow)] sm:p-5">
        <div className="flex h-fit w-14 shrink-0 flex-col items-center rounded-2xl bg-sun py-2.5 text-onamb">
          <span className="font-display text-xl leading-none font-extrabold">{question.marks}</span>
          <span className="text-[11px] font-bold">{question.marks === 1 ? "mark" : "marks"}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full bg-soft px-2.5 py-1 text-pri">
              {question.year} · {question.session === "odd" ? "Odd" : "Even"} semester
            </span>
            {unit && (
              <span className="rounded-full border border-line px-2.5 py-1 text-mute">
                Unit {unit.number}
              </span>
            )}
          </div>
          <p className="mt-2.5 text-[15px] leading-relaxed break-words whitespace-pre-wrap">
            {question.number && <b className="mr-2 text-pri">{question.number}</b>}
            {question.text}
          </p>
          {askAi && (
            <Link
              to="/student/ai"
              state={{
                prompt: `Explain how to answer this exam question: ${question.text}`.slice(0, 1000),
              }}
              className="mt-3 inline-flex items-center gap-2 rounded-full bg-soft px-3.5 py-1.5 text-sm font-semibold text-pri no-underline transition hover:bg-brand hover:text-white"
            >
              <Icon name="chat" size={16} fill="currentColor" fillOpacity={0.18} />
              Ask AI about this
            </Link>
          )}
        </div>
      </Card>
    </li>
  );
}

/** The previous year questions of one subject, with filters. */
export function QuestionList({
  subjectId,
  askAi = true,
  initialQuery = "",
}: {
  subjectId: string;
  askAi?: boolean;
  initialQuery?: string;
}) {
  const [year, setYear] = useState("");
  const [session, setSession] = useState("");
  const [marks, setMarks] = useState("");
  const [unitId, setUnitId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [text, setText] = useState(initialQuery);
  const typed = useSettled(text.trim());
  // The server needs at least two letters to search.
  const search: Search = {
    year,
    session,
    marks,
    unitId,
    topicId,
    q: typed.length >= 2 ? typed : "",
  };
  const filtered = Object.values(search).some(Boolean);
  const clear = () => {
    for (const set of [setYear, setSession, setMarks, setUnitId, setTopicId, setText]) set("");
  };

  const filters = useQuery({
    queryKey: ["questions", subjectId, "filters"],
    queryFn: () => examsApi.filters(subjectId),
  });
  const tree = useQuery({
    queryKey: ["subject", subjectId],
    queryFn: () => syllabusApi.subject(subjectId),
  });
  const list = useInfiniteQuery({
    queryKey: ["questions", subjectId, search],
    queryFn: ({ pageParam }) => examsApi.questions(subjectId, search, pageParam),
    initialPageParam: 1,
    // A full page means there may be more.
    getNextPageParam: (last, pages) => (last.length === PAGE_SIZE ? pages.length + 1 : undefined),
  });
  const units = tree.data?.units ?? [];
  const topics = units
    .filter((unit) => !unitId || unit._id === unitId)
    .flatMap((unit) => unit.topics);
  const questions = list.data?.pages.flat();

  return (
    <div className="space-y-4">
      <Card className="space-y-4">
        <CardHeader
          icon="search"
          title="Find questions"
          aside={
            filtered && (
              <button
                type="button"
                onClick={clear}
                className="cursor-pointer font-semibold text-pri hover:underline"
              >
                Clear filters
              </button>
            )
          }
        />
        <Input
          label="Search in questions"
          type="search"
          maxLength={100}
          placeholder="e.g. theorem"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Select label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
            <option value="">All years</option>
            {filters.data?.years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </Select>
          <Select
            label="Exam session"
            value={session}
            onChange={(event) => setSession(event.target.value)}
          >
            <option value="">Any session</option>
            <option value="odd">Odd (December)</option>
            <option value="even">Even (June)</option>
          </Select>
          <Select
            label="Unit"
            value={unitId}
            onChange={(e) => {
              setUnitId(e.target.value);
              setTopicId("");
            }}
          >
            <option value="">All units</option>
            {units.map((u) => (
              <option key={u._id} value={u._id}>
                Unit {u.number}: {u.title}
              </option>
            ))}
          </Select>
          <Select
            label="Topic"
            value={topicId}
            disabled={topics.length === 0}
            onChange={(event) => setTopicId(event.target.value)}
          >
            <option value="">All topics</option>
            {topics.map((topic) => (
              <option key={topic._id} value={topic._id}>
                {topic.title}
              </option>
            ))}
          </Select>
          <Select label="Marks" value={marks} onChange={(e) => setMarks(e.target.value)}>
            <option value="">Any marks</option>
            {filters.data?.marks.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {list.isError ? (
        <Card>
          <p role="alert" className="mb-3 font-medium text-warn">
            Could not load the questions.
          </p>
          <Button onClick={() => void list.refetch()}>Try again</Button>
        </Card>
      ) : !questions ? (
        <p className="text-mute">Loading questions…</p>
      ) : questions.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 py-10 text-center">
          <IconTile name="exam" size={56} />
          <p className="text-sm text-mute">
            {filtered
              ? "No questions match. Try removing a filter."
              : "No question papers have been added for this subject yet."}
          </p>
        </Card>
      ) : (
        <>
          <ul className="space-y-3">
            {questions.map((q) => (
              <Item
                key={q._id}
                question={q}
                unit={units.find((u) => u._id === q.unitId)}
                askAi={askAi}
              />
            ))}
          </ul>
          {list.hasNextPage && (
            <Button disabled={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
              Show more
            </Button>
          )}
        </>
      )}
    </div>
  );
}
