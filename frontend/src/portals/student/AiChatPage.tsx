import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Icon, type IconName } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { cn, IconTile } from "@/components/ui";
import { Answer } from "@/features/ai/Answer";
import { aiApi, type Language, type Message } from "@/features/ai/api";
import { useAuth } from "@/features/auth/AuthProvider";
import { usePageMeta } from "@/lib/usePageMeta";
import { initials } from "./StudentLayout";

const LANGS: { code: Language; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "bn", label: "বাং" },
  { code: "hi", label: "हि" },
];
/** Starter questions on the welcome screen. */
const SUGGESTIONS: { subject: string; icon: IconName; question: string }[] = [
  { subject: "Electrical", icon: "flask", question: "Explain Kirchhoff's laws simply" },
  { subject: "Mathematics", icon: "chart", question: "Rolle's theorem with an example" },
  { subject: "Programming", icon: "nodes", question: "Pointers vs arrays in C" },
  { subject: "Physics", icon: "rocket", question: "What is Newton's second law?" },
];

function Avatar({ mine, name }: { mine: boolean; name?: string }) {
  if (!mine) return <IconTile name="chat" tone="brand" size={36} />;
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-[30%] bg-sun font-display text-[13px] font-bold text-onamb">
      {initials(name)}
    </span>
  );
}

function Bubble({ message, name }: { message: Message; name?: string }) {
  const mine = message.role === "user";
  return (
    <div className={cn("flex animate-rise gap-3", mine && "flex-row-reverse")}>
      <Avatar mine={mine} name={name} />
      <div
        className={cn(
          "max-w-[660px] min-w-0 px-[18px] py-3.5 text-[15px] leading-[1.65] break-words",
          mine
            ? "rounded-[20px] rounded-tr-md bg-brand whitespace-pre-wrap text-white shadow-glow"
            : "rounded-[20px] rounded-tl-md border border-line bg-card text-ink",
        )}
      >
        {mine ? message.content : <Answer text={message.content} />}
      </div>
    </div>
  );
}

/** Three dots that show the AI is working. */
function Dots() {
  return (
    <span aria-hidden="true" className="flex gap-1">
      {[0, 200, 400].map((delay) => (
        <span
          key={delay}
          className="size-2 animate-blink rounded-full bg-pri"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </span>
  );
}

/** AI doubt solver (F-34). */
export default function AiChatPage() {
  usePageMeta("AI doubt solver - EngiMate", "Ask your study questions.");
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const prefill = (useLocation().state as { prompt?: string } | null)?.prompt ?? "";
  const [language, setLanguage] = useState<Language>(user?.language ?? "en");
  const [chatId, setChatId] = useState<string>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState(prefill);
  /** the answer so far, while it is still being written */
  const [partial, setPartial] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  /** false once the student scrolls up to read, so new words do not pull them back down */
  const following = useRef(true);

  const usage = useQuery({ queryKey: ["ai", "usage"], queryFn: aiApi.usage });
  const chats = useQuery({ queryKey: ["ai", "chats"], queryFn: aiApi.chats });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["ai"] });

  const ask = useMutation({
    mutationFn: (input: Parameters<typeof aiApi.ask>[0]) => {
      setPartial("");
      return aiApi.ask(input, (token) => setPartial((text) => text + token));
    },
    onSuccess: ({ conversationId, answer }, { question }) => {
      setChatId(conversationId);
      setMessages((m) => [
        ...m,
        { role: "user", content: question },
        { role: "assistant", content: answer },
      ]);
      return refresh();
    },
    // put the question back so it is not lost
    onError: (_error, { question }) => setDraft(question),
  });
  const open = useMutation({
    mutationFn: aiApi.chat,
    onSuccess: (chat) => {
      following.current = true;
      setChatId(chat._id);
      setMessages(chat.messages);
      ask.reset();
    },
  });
  const remove = useMutation({
    mutationFn: aiApi.remove,
    onSuccess: (_data, id) => {
      if (id === chatId) startNew();
      return refresh();
    },
  });
  // switching chats while an answer is on the way would put it in the wrong one
  const busy = ask.isPending || open.isPending;

  function startNew() {
    setChatId(undefined);
    setMessages([]);
    ask.reset();
  }

  function send(text: string) {
    const question = text.trim();
    if (question.length < 2 || busy) return;
    following.current = true;
    setDraft("");
    ask.mutate({ question, language, ...(chatId && { conversationId: chatId }) });
  }
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(draft);
  };

  useEffect(() => {
    if (following.current) end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, ask.isPending]);

  useEffect(() => {
    const box = scroller.current;
    if (box && following.current) box.scrollTop = box.scrollHeight;
  }, [partial]);

  const home = user?.role === "platformAdmin" ? "/admin" : "/student";
  return (
    <div className="flex h-dvh flex-col bg-bg text-ink">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-card px-4 py-3 sm:px-6">
        {/* phones have a back button below instead */}
        <span className="max-sm:hidden">
          <Logo to={home} size="sm" />
        </span>
        <span aria-hidden="true" className="hidden h-8 w-px bg-line sm:block" />
        <div className="flex items-center gap-2.5">
          <IconTile name="chat" tone="brand" size={36} className="max-sm:hidden" />
          <h1 className="font-display text-[17px] leading-tight font-bold">AI doubt solver</h1>
        </div>
        {usage.data && (
          <span className="rounded-full bg-soft px-3 py-1.5 text-[13px] font-semibold text-pri">
            {usage.data.remaining}
            <span className="max-sm:hidden"> of {usage.data.limit} questions</span> left
            <span className="max-sm:hidden"> today</span>
          </span>
        )}
        <div className="ml-auto flex items-center gap-2.5">
          <div
            role="group"
            aria-label="Answer language"
            className="flex rounded-xl border border-line bg-bg2 p-[3px]"
          >
            {LANGS.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLanguage(l.code)}
                aria-pressed={language === l.code}
                className={cn(
                  "cursor-pointer rounded-[9px] px-3 py-[7px] text-[13px] font-semibold",
                  language === l.code ? "bg-brand text-white" : "text-mute hover:text-pri",
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
          <ThemeToggle />
        </div>
      </header>

      {/* on phones the list of past chats becomes a dropdown */}
      <div className="flex gap-2 border-b border-line bg-card px-4 py-2 md:hidden">
        <Link
          to={home}
          aria-label="Back to dashboard"
          className="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-pri no-underline"
        >
          ←
        </Link>
        <select
          aria-label="Past chats"
          value={chatId ?? ""}
          disabled={busy}
          onChange={(e) => (e.target.value ? open.mutate(e.target.value) : startNew())}
          className="min-w-0 flex-1 rounded-lg border border-line bg-bg2 px-2 text-sm text-ink"
        >
          <option value="">New question</option>
          {chats.data?.map((c) => (
            <option key={c._id} value={c._id}>
              {c.title}
            </option>
          ))}
        </select>
      </div>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[280px] shrink-0 flex-col border-r border-line bg-card p-[18px] md:flex">
          <button
            type="button"
            onClick={startNew}
            disabled={busy}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-brand p-3.5 text-sm font-bold text-white shadow-glow transition hover:-translate-y-0.5 disabled:opacity-60 disabled:hover:translate-y-0"
          >
            <Icon name="plus" size={16} strokeWidth={2.4} /> New question
          </button>
          <h2 className="mt-5.5 mb-2.5 px-1 text-xs font-bold tracking-wider text-mute uppercase">
            Past chats
          </h2>
          {chats.data?.length === 0 && <p className="px-1 text-sm text-mute">None yet.</p>}
          <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto text-sm">
            {chats.data?.map((c) => (
              <li
                key={c._id}
                className={cn(
                  "flex items-center rounded-[10px]",
                  c._id === chatId ? "bg-soft font-semibold text-pri" : "text-mute hover:bg-soft",
                )}
              >
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => open.mutate(c._id)}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 px-3 py-2.5 text-left"
                >
                  <Icon name="chat" size={16} className="shrink-0" />
                  <span className="truncate">{c.title}</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete chat "${c.title}"`}
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm("Delete this chat?")) remove.mutate(c._id);
                  }}
                  className="cursor-pointer px-2.5 py-2 text-lg leading-none text-mute hover:text-warn"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
          <Link
            to={home}
            className="mt-4 block text-sm font-semibold text-pri no-underline hover:underline"
          >
            ← Back to dashboard
          </Link>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div
            ref={scroller}
            // only the student's own wheel or finger changes this, not our scrolling
            onWheel={(e) => e.deltaY < 0 && (following.current = false)}
            onTouchMove={() => (following.current = false)}
            onScroll={(e) => {
              const box = e.currentTarget;
              if (box.scrollHeight - box.scrollTop - box.clientHeight < 40)
                following.current = true;
            }}
            className="flex-1 overflow-y-auto"
          >
            <div
              aria-live="polite"
              aria-busy={ask.isPending}
              className="mx-auto flex w-full max-w-[860px] flex-col gap-4.5 p-4 sm:p-7"
            >
              {messages.length === 0 && !ask.isPending && (
                <div className="animate-rise py-4 text-center sm:py-8">
                  <IconTile name="chat" tone="brand" size={76} className="mx-auto animate-floaty" />
                  <p className="mt-5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">
                    Hi {user?.name.split(" ")[0] ?? "there"},{" "}
                    <span className="text-pri">what is your doubt?</span>
                  </p>
                  <p className="mt-2 text-mute">Ask about anything you are studying.</p>
                  <div className="mx-auto mt-6 grid max-w-[640px] grid-cols-1 gap-3 text-left sm:grid-cols-2">
                    {SUGGESTIONS.map((s, i) => (
                      <button
                        key={s.question}
                        type="button"
                        onClick={() => send(s.question)}
                        className="group flex cursor-pointer items-center gap-3 rounded-[20px] border border-line bg-card p-4 text-left transition hover:-translate-y-0.5 hover:border-pri hover:shadow-[0_14px_32px_var(--glow)]"
                      >
                        <IconTile name={s.icon} tone={i % 2 ? "amber" : "soft"} size={42} />
                        <span className="min-w-0">
                          <span className="block text-xs font-bold tracking-wide text-mute uppercase">
                            {s.subject}
                          </span>
                          <span className="block text-sm font-semibold text-ink">{s.question}</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m, i) => (
                <Bubble key={i} message={m} name={user?.name} />
              ))}
              {ask.isPending && (
                <>
                  <Bubble
                    message={{ role: "user", content: ask.variables.question }}
                    name={user?.name}
                  />
                  {partial && <Bubble message={{ role: "assistant", content: partial }} />}
                  <p role="status" className="ml-12 flex items-center gap-2.5 text-sm text-mute">
                    <Dots />
                    {partial ? "Still writing…" : "Thinking… the first words can take a while."}
                  </p>
                </>
              )}
              {(ask.isError || open.isError || remove.isError) && (
                <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
                  {(ask.error ?? open.error ?? remove.error)?.message}
                </p>
              )}
              <div ref={end} />
            </div>
          </div>

          <form onSubmit={submit} className="px-4 pt-2 pb-4 sm:px-7">
            <div className="mx-auto max-w-[860px]">
              <div className="flex items-center gap-2.5 rounded-[22px] border border-line bg-card py-2 pr-2 pl-5 shadow-glow transition focus-within:border-pri focus-within:ring-4 focus-within:ring-pri/15">
                <label className="flex flex-1">
                  <span className="sr-only">Your question</span>
                  <input
                    type="text"
                    maxLength={2000}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Type your question..."
                    className="w-full min-w-0 flex-1 border-0 bg-transparent py-2.5 text-[15px] text-ink outline-none placeholder:text-mute focus-visible:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  aria-label="Send question"
                  disabled={busy || draft.trim().length < 2}
                  className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl bg-brand text-white transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
                >
                  <Icon name="arrow" size={18} strokeWidth={2.2} />
                </button>
              </div>
              <p className="mt-2 text-center text-xs text-mute">
                AI answers can be wrong. Check important facts with your notes or teacher.
              </p>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
