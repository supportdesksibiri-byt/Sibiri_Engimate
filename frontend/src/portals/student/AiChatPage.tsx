import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { cn } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { initials } from "./StudentLayout";

type Msg = { me: boolean; text: string };

const LANGS = ["EN", "বাং", "हि"] as const;
const RECENT = [
  "Kirchhoff's laws",
  "Rolle's theorem example",
  "Pointers vs arrays in C",
  "Hardness of water numericals",
];

/** Canned replies for the preview. Replace `reply()` with a streamed call to /api/v1/ai/chat when the AI module ships. */
const SUGGESTIONS: Record<string, { q: string; a: string }> = {
  numerical: {
    q: "Give me a solved numerical",
    a: "Find I1 in a two-loop circuit: 10 V source, R1 = 2 Ω, R2 = 3 Ω, R3 = 6 Ω.\n\nStep 1: KVL on loop 1: 10 = 2·I1 + 6·(I1 − I2)\nStep 2: KVL on loop 2: 0 = 3·I2 + 6·(I2 − I1)\nStep 3: From step 2, I1 = 1.5·I2\nStep 4: Substitute: 10 = 8·(1.5·I2) − 6·I2 = 6·I2 → I2 ≈ 1.67 A, I1 = 2.5 A",
  },
  quiz: {
    q: "Quiz me on this",
    a: "Q1. KCL is based on conservation of what?\n(a) Energy  (b) Charge  (c) Momentum  (d) Power\n\nReply with your answer and I’ll explain.",
  },
  mindmap: {
    q: "Make a mind map",
    a: "Done! Your mind map “Kirchhoff’s laws” is saved in Notes › Mind maps, with branches for KCL, KVL, sign conventions and solved examples.",
  },
};

const FIRST: Msg[] = [
  { me: true, text: "Can you explain Kirchhoff’s laws simply? I have the CA test next week." },
  {
    me: false,
    text: "Sure! Think of a circuit like water pipes.\n\nKCL (current law): at any junction, current going in = current coming out. Charge doesn’t pile up.\n\nKVL (voltage law): around any closed loop, the voltage rises and drops add up to zero. Energy is conserved.\n\nExam tip: this came in your PYQs in 2019, 2021 and 2022 as a 5-mark numerical. Want a solved example?",
  },
];

export default function AiChatPage() {
  const { user } = useAuth();
  const prefill = (useLocation().state as { prompt?: string } | null)?.prompt ?? "";
  const [lang, setLang] = useState<(typeof LANGS)[number]>("EN");
  const [msgs, setMsgs] = useState<Msg[]>(prefill ? [] : FIRST);
  const [draft, setDraft] = useState(prefill);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [msgs]);

  const add = (q: string, a: string) => {
    setMsgs((m) => [...m, { me: true, text: q }, { me: false, text: a }]);
    setDraft("");
  };
  const send = (e: FormEvent) => {
    e.preventDefault();
    const q = draft.trim();
    if (q)
      add(
        q,
        "Good question. Here is a step-by-step answer based on your syllabus notes. (Preview: the real local AI will write this answer once the AI service is connected.)",
      );
  };

  return (
    <div className="flex h-screen flex-col bg-bg text-ink">
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-line bg-card px-4 py-3 sm:px-6">
        <Logo to="/student" size="sm" />
        <span className="text-line">/</span>
        <span className="font-display text-[17px] font-semibold">AI doubt solver</span>
        <span className="inline-flex items-center gap-[7px] rounded-full border border-line bg-bg2 px-[11px] py-1.5 text-[13px] font-semibold text-ok">
          <span className="size-2 rounded-full bg-ok" />
          Preview · demo answers
        </span>
        <div className="ml-auto flex items-center gap-2.5">
          <div
            role="group"
            aria-label="Answer language"
            className="flex rounded-xl border border-line bg-bg2 p-[3px]"
          >
            {LANGS.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-pressed={lang === l}
                className={cn(
                  "cursor-pointer rounded-[9px] px-3 py-[7px] text-[13px] font-semibold",
                  lang === l ? "bg-btn text-white" : "text-mute",
                )}
              >
                {l}
              </button>
            ))}
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="hidden w-[280px] shrink-0 border-r border-line bg-card p-[18px] md:block">
          <button
            type="button"
            onClick={() => setMsgs([])}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-btn p-3 text-sm font-bold text-white"
          >
            <Icon name="plus" size={16} strokeWidth={2.4} /> New question
          </button>
          <div className="mt-5.5 mb-2.5 px-1 text-xs font-bold tracking-wider text-mute uppercase">
            Recent
          </div>
          <ul className="flex flex-col gap-1 text-sm">
            {RECENT.map((r, i) => (
              <li
                key={r}
                className={cn(
                  "rounded-[10px] px-3 py-2.5",
                  i === 0 ? "bg-soft font-semibold text-pri" : "text-mute",
                )}
              >
                {r}
              </li>
            ))}
          </ul>
          <Link
            to="/student"
            className="mt-6 block text-sm font-semibold text-pri no-underline hover:underline"
          >
            ← Back to dashboard
          </Link>
        </aside>

        <main className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto flex w-full max-w-[860px] flex-col gap-4.5 p-4 sm:p-7">
              <div className="flex flex-wrap gap-2 text-[13px]">
                {["Basic Electrical Engg.", "Unit 1 · DC circuits", "MAKAUT · Sem 1"].map((t) => (
                  <span key={t} className="rounded-lg border border-line bg-bg2 px-[11px] py-1.5">
                    {t}
                  </span>
                ))}
              </div>
              {msgs.length === 0 && (
                <p className="py-10 text-center text-mute">
                  Ask about any topic in your syllabus, or pick a suggestion below.
                </p>
              )}
              {msgs.map((m, i) => (
                <div
                  key={i}
                  className={cn("flex animate-rise gap-3", m.me ? "flex-row-reverse" : "flex-row")}
                >
                  <span
                    className={cn(
                      "flex size-9 shrink-0 items-center justify-center rounded-full font-display text-[13px] font-bold",
                      m.me ? "bg-amb text-onamb" : "bg-soft text-pri",
                    )}
                  >
                    {m.me ? initials(user?.name) : "AI"}
                  </span>
                  <div
                    className={cn(
                      "max-w-[640px] rounded-[18px] border border-line px-[18px] py-3.5 text-[15px] leading-[1.6] whitespace-pre-line",
                      m.me ? "bg-btn text-white" : "bg-card text-ink",
                    )}
                  >
                    {m.text}
                  </div>
                </div>
              ))}
              {msgs.length > 1 && !msgs[msgs.length - 1]!.me && (
                <div className="ml-12 flex flex-wrap items-center gap-2 text-[13px]">
                  <span className="font-semibold text-mute">Sources:</span>
                  {["BEE notes · Unit 1.3", "PYQ 2022 Q4(b)", "Video · NPTEL lecture 3"].map(
                    (s) => (
                      <span
                        key={s}
                        className="rounded-lg bg-soft px-2.5 py-1.5 font-semibold text-pri"
                      >
                        {s}
                      </span>
                    ),
                  )}
                  <span className="ml-auto text-mute">Sample sources (preview)</span>
                </div>
              )}
              <div ref={end} />
            </div>
          </div>

          <form onSubmit={send} className="border-t border-line bg-card px-4 py-4 sm:px-7">
            <div className="mx-auto max-w-[860px]">
              <div className="mb-3 flex flex-wrap gap-2">
                {Object.entries(SUGGESTIONS).map(([k, s]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => add(s.q, s.a)}
                    className="cursor-pointer rounded-[10px] border border-line bg-bg2 px-3 py-2 text-[13px] font-semibold text-ink"
                  >
                    {s.q}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-bg2 py-2 pr-2 pl-4">
                <label className="flex flex-1">
                  <span className="sr-only">Your question</span>
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Ask about any topic in your syllabus..."
                    className="flex-1 border-0 bg-transparent py-2.5 text-[15px] text-ink outline-none placeholder:text-mute"
                  />
                </label>
                <button
                  type="button"
                  aria-label="Speak your question (coming soon)"
                  disabled
                  className="flex size-11 cursor-not-allowed items-center justify-center rounded-xl border border-line bg-card text-pri opacity-60"
                >
                  <Icon name="mic" size={18} strokeWidth={2} />
                </button>
                <button
                  type="button"
                  aria-label="Attach a photo of the question (coming soon)"
                  disabled
                  className="flex size-11 cursor-not-allowed items-center justify-center rounded-xl border border-line bg-card text-pri opacity-60"
                >
                  <Icon name="camera" size={18} strokeWidth={2} />
                </button>
                <button
                  type="submit"
                  aria-label="Send question"
                  className="flex size-11 cursor-pointer items-center justify-center rounded-xl bg-btn text-white"
                >
                  <Icon name="arrow" size={18} strokeWidth={2.2} />
                </button>
              </div>
              <div className="mt-2 text-xs text-mute">
                Runs on your own computer. Cloud AI is used only if the local model is busy, and
                never for voice.
              </div>
            </div>
          </form>
        </main>
      </div>
    </div>
  );
}
