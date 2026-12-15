import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Icon } from "@/components/brand/Icon";
import { Button, Card, cn, Textarea } from "@/components/ui";
import { communityApi, type Answer, type Kind, type Question } from "./api";
import { Author } from "./Author";

/** Runs a change, then reads the questions and answers again. */
function useChange<T = void>(change: (input: T) => Promise<unknown>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () => client.invalidateQueries({ queryKey: ["community"] }),
  });
}

function Problem({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <p role="alert" className="mt-2 text-xs font-semibold text-warn">
      {error.message}
    </p>
  );
}

type Post = Pick<Question, "_id" | "votes" | "voted" | "mine" | "reported">;

/** The up arrow with the number of votes. Pressing it again takes the vote back. */
function Vote({ kind, post, label }: { kind: Kind; post: Post; label: string }) {
  const vote = useChange(() => communityApi.vote(kind, post._id, !post.voted));
  return (
    <div className="w-12 shrink-0 self-start">
      <button
        type="button"
        aria-pressed={post.voted}
        aria-label={`Vote for ${label}, ${post.votes} votes`}
        title={post.mine ? "You cannot vote for your own post" : undefined}
        disabled={post.mine || vote.isPending}
        onClick={() => vote.mutate()}
        className={cn(
          "flex w-full cursor-pointer flex-col items-center gap-0.5 rounded-2xl border py-2 font-display text-sm font-bold transition-colors disabled:cursor-default",
          post.voted
            ? "border-transparent bg-brand text-white"
            : "border-line text-pri enabled:hover:border-pri",
        )}
      >
        <Icon name="arrow" size={16} strokeWidth={2.5} className="-rotate-90" />
        {post.votes}
      </button>
      <Problem error={vote.error} />
    </div>
  );
}

const linkStyle = "cursor-pointer text-xs font-semibold text-mute";

/** Delete for your own post, Report for someone else's. */
function PostActions({ kind, post, label }: { kind: Kind; post: Post; label: string }) {
  const report = useChange(() => communityApi.report(kind, post._id));
  const remove = useChange(() => communityApi.remove(kind, post._id));
  if (post.mine)
    return (
      <>
        <button
          type="button"
          aria-label={`Delete ${label}`}
          disabled={remove.isPending}
          onClick={() => window.confirm("Delete this post?") && remove.mutate()}
          className={cn(linkStyle, "hover:text-warn")}
        >
          Delete
        </button>
        <Problem error={remove.error} />
      </>
    );
  if (post.reported)
    return (
      <span role="status" className="text-xs font-semibold text-mute">
        Reported
      </span>
    );
  return (
    <>
      <button
        type="button"
        aria-label={`Report ${label}`}
        disabled={report.isPending}
        onClick={() => report.mutate()}
        className={cn(linkStyle, "hover:text-warn")}
      >
        Report
      </button>
      <Problem error={report.error} />
    </>
  );
}

function AnswerRow({ answer, question }: { answer: Answer; question: Question }) {
  const accept = useChange(() =>
    communityApi.accept(question._id, answer.accepted ? null : answer._id),
  );
  const label = `answer by ${answer.author.name}`;
  return (
    <li
      className={cn(
        "flex gap-3 rounded-2xl border p-3",
        answer.accepted ? "border-ok" : "border-line",
      )}
    >
      <Vote kind="answers" post={answer} label={label} />
      <div className="min-w-0 flex-1">
        {answer.accepted && (
          <p className="mb-1 flex items-center gap-1 text-xs font-bold text-ok">
            <Icon name="check" size={13} strokeWidth={3} /> Marked as helpful
          </p>
        )}
        <p className="text-sm break-words whitespace-pre-wrap">{answer.text}</p>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <Author author={answer.author} createdAt={answer.createdAt} />
          <span className="flex flex-wrap items-center gap-3">
            {question.mine && (
              <button
                type="button"
                disabled={accept.isPending}
                onClick={() => accept.mutate()}
                className={cn(linkStyle, "hover:text-ok")}
              >
                {answer.accepted ? "Remove mark" : "Mark as helpful"}
              </button>
            )}
            <PostActions kind="answers" post={answer} label={label} />
          </span>
        </div>
        <Problem error={accept.error} />
      </div>
    </li>
  );
}

function Answers({ question }: { question: Question }) {
  const [text, setText] = useState("");
  const answers = useQuery({
    queryKey: ["community", "answers", question._id],
    queryFn: () => communityApi.answers(question._id),
  });
  const post = useChange((value: string) => communityApi.answer(question._id, value));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (text.trim().length < 5) return;
    post.mutate(text.trim(), { onSuccess: () => setText("") });
  };

  return (
    <div className="mt-4 space-y-3 border-t border-line pt-4">
      {answers.isPending && <p className="text-sm text-mute">Loading answers…</p>}
      <Problem error={answers.error} />
      {!!answers.data?.length && (
        <ul className="space-y-2.5">
          {answers.data.map((a) => (
            <AnswerRow key={a._id} answer={a} question={question} />
          ))}
        </ul>
      )}
      <form onSubmit={submit} className="space-y-2">
        <Textarea
          label="Your answer"
          rows={3}
          maxLength={2000}
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <Button type="submit" variant="outline" disabled={text.trim().length < 5 || post.isPending}>
          Post answer
        </Button>
        <Problem error={post.error} />
      </form>
    </div>
  );
}

export function QuestionCard({ question }: { question: Question }) {
  const [open, setOpen] = useState(false);
  const count = question.answerCount;

  return (
    <li>
      <Card className="p-4 sm:p-5">
        <article className="flex gap-3 sm:gap-4">
          <Vote kind="questions" post={question} label={question.title} />
          <div className="min-w-0 flex-1">
            <span className="rounded-full bg-soft px-2.5 py-0.5 text-xs font-bold text-pri">
              {question.topic}
            </span>
            <h3 className="mt-2 font-display font-semibold break-words">{question.title}</h3>
            {question.details && (
              <p className="mt-1 text-sm break-words whitespace-pre-wrap text-mute">
                {question.details}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <Author author={question.author} createdAt={question.createdAt} />
              <span className="flex flex-wrap items-center gap-3">
                <PostActions kind="questions" post={question} label={question.title} />
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpen(!open)}
                  className={cn(
                    "flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold",
                    count ? "border-line text-pri" : "border-amb text-ambt",
                  )}
                >
                  <Icon name="chat" size={14} />
                  {count === 0 ? "Answer first" : `${count} answer${count === 1 ? "" : "s"}`}
                </button>
              </span>
            </div>
          </div>
        </article>

        {open && <Answers question={question} />}
      </Card>
    </li>
  );
}
