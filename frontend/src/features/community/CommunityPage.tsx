import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { Button, Card, CardHeader, cn, Input, Select, Textarea, Tips } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { communityApi, TOPICS, type Topic, type View } from "./api";
import { QuestionCard } from "./QuestionCard";

const VIEWS = [
  { id: "new", label: "Newest" },
  { id: "top", label: "Most voted" },
  { id: "open", label: "Unanswered" },
  { id: "mine", label: "My questions" },
] as const satisfies readonly { id: View; label: string }[];

const RULES = [
  "Be kind. Everyone was in first year once.",
  "Do not share phone numbers or passwords.",
  "Explain the steps. Do not just give the answer.",
  "Report anything rude or unsafe.",
];

/** Questions and answers between students (F-64, F-65). */
export default function CommunityPage() {
  usePageMeta("Community - EngiMate", "Ask and answer questions with other students.");
  const client = useQueryClient();
  const [view, setView] = useState<View>("new");
  const [topic, setTopic] = useState<Topic | "">("");
  const [search, setSearch] = useState("");
  const [wanted, setWanted] = useState("");
  const [asking, setAsking] = useState(false);
  const [draft, setDraft] = useState({ title: "", details: "", topic: "" });

  // search after the typing stops, not on every letter
  useEffect(() => {
    const timer = setTimeout(() => setWanted(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const list = useInfiniteQuery({
    queryKey: ["community", "questions", view, topic, wanted],
    queryFn: ({ pageParam }) => communityApi.list(view, topic, wanted, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.hasMore ? pages.length + 1 : undefined),
  });
  const shown = list.data?.pages.flatMap((page) => page.items) ?? [];

  const post = useMutation({
    mutationFn: communityApi.ask,
    onSuccess: () => {
      setDraft({ title: "", details: "", topic: "" });
      setAsking(false);
      setView("new");
      setTopic("");
      setSearch("");
      setWanted("");
      return client.invalidateQueries({ queryKey: ["community"] });
    },
  });
  const ready = draft.title.trim().length >= 10 && draft.topic !== "";

  const ask = (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    post.mutate({
      title: draft.title.trim(),
      details: draft.details.trim(),
      topic: draft.topic as Topic,
    });
  };

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] bg-brand p-6 text-white">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-bold">Stuck on something?</h2>
          <p className="mt-1 text-sm text-white/80">Ask your seniors and classmates.</p>
        </div>
        <Button variant="amber" aria-expanded={asking} onClick={() => setAsking(!asking)}>
          Ask a question
        </Button>
      </div>

      {asking && (
        <Card className="animate-rise">
          <CardHeader icon="pen" tone="brand" title="Your question" />
          <form onSubmit={ask} className="mt-4 space-y-3">
            <Input
              label="Question"
              placeholder="Write it in one clear line"
              hint="At least 10 characters."
              maxLength={160}
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            />
            <Textarea
              label="Details (optional)"
              rows={4}
              maxLength={2000}
              value={draft.details}
              onChange={(e) => setDraft({ ...draft, details: e.target.value })}
            />
            <Select
              label="Topic"
              value={draft.topic}
              onChange={(e) => setDraft({ ...draft, topic: e.target.value })}
            >
              <option value="">Choose a topic</option>
              {TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </Select>
            <Button type="submit" disabled={!ready || post.isPending}>
              Post question
            </Button>
            {post.error && (
              <p role="alert" className="text-sm font-semibold text-warn">
                {post.error.message}
              </p>
            )}
          </form>
        </Card>
      )}

      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-4">
          <Input
            label="Search questions"
            type="search"
            icon="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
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
          {list.isPending ? (
            <p className="text-sm text-mute">Loading questions…</p>
          ) : list.isError && shown.length === 0 ? (
            <p role="alert" className="text-sm font-semibold text-warn">
              {list.error.message}
            </p>
          ) : shown.length === 0 ? (
            <Card className="border-dashed text-center">
              <p className="text-sm text-mute">No questions match. Ask the first one.</p>
            </Card>
          ) : (
            <ul className="space-y-3">
              {shown.map((q) => (
                <QuestionCard key={q._id} question={q} />
              ))}
            </ul>
          )}
          {list.hasNextPage && (
            <Button
              variant="outline"
              loading={list.isFetchingNextPage}
              onClick={() => void list.fetchNextPage()}
            >
              Show more
            </Button>
          )}
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader icon="compass" title="Topics" />
            <div role="group" aria-label="Topic filter" className="mt-4 flex flex-wrap gap-2">
              {TOPICS.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={topic === t}
                  onClick={() => setTopic(topic === t ? "" : t)}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1.5 text-xs font-bold",
                    topic === t
                      ? "border-transparent bg-brand text-white"
                      : "border-line text-mute hover:border-pri hover:text-pri",
                  )}
                >
                  {t}
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <CardHeader icon="heart" tone="amber" title="Community rules" />
            <Tips tips={RULES} />
          </Card>
        </div>
      </div>
    </div>
  );
}
