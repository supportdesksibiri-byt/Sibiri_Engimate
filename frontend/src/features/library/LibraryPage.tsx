import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardHeader, Input, Select, cn } from "@/components/ui";
import type { IconName } from "@/components/brand/Icon";
import { Extract, type Row } from "@/features/tools/Extract";
import { useItems } from "@/features/tools/items";
import { Pills } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";
import {
  libraryApi,
  type Book,
  type Cert,
  type Competition,
  type Entry,
  type Idea,
  type Kind,
  type Software,
  type Standard,
} from "./api";

type Saved = { kind: Kind; branch: string; id: string; title: string };

const PAGES: Record<
  Kind,
  { title: string; hint: string; icon: IconName; levels?: readonly string[]; note: string }
> = {
  standards: {
    title: "Standards and codes",
    hint: "The key standards for your branch, what each covers and who publishes it.",
    icon: "exam",
    note: "Standards are updated often. Open the publisher's site for the latest version.",
  },
  certifications: {
    title: "Certifications",
    hint: "Professional certificates that help you get a job, from first steps to expert.",
    icon: "check",
    levels: ["Beginner", "Intermediate", "Advanced"],
    note: "Fees and rules change every year. Confirm them on the official site.",
  },
  competitions: {
    title: "Competitions",
    hint: "Hackathons, design and robotics contests you can join as a student.",
    icon: "rocket",
    note: "Dates and rules change every year. Confirm them on the organiser's site.",
  },
  ideas: {
    title: "Project ideas",
    hint: "Ideas for your mini and final-year project, from easy to expert.",
    icon: "flask",
    levels: ["Beginner", "Advanced", "Expert"],
    note: "Use an idea as a start. Talk to your guide and change it to fit your college.",
  },
  books: {
    title: "Books and exams",
    hint: "Standard textbooks for your branch. Tags show if a book is for exams, reference, GATE or placement.",
    icon: "book",
    levels: ["Exam", "Reference", "GATE", "Placement"],
    note: "Ask your teachers which edition your university follows.",
  },
  software: {
    title: "Simulation software",
    hint: "Tools engineers in your branch use, with their licence type.",
    icon: "nodes",
    note: "Licence terms change. Check the vendor's student page before you install.",
  },
};

const tag = "rounded-full bg-soft px-3 py-1 text-xs font-bold text-pri";

function Link({ href, children }: { href: string | null; children: string }) {
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer noopener"
      className="text-sm font-semibold text-pri underline underline-offset-2"
    >
      {children}
    </a>
  );
}

function Body({ kind, e }: { kind: Kind; e: Entry }) {
  switch (kind) {
    case "standards": {
      const s = e as Standard;
      return (
        <>
          <h3 className="font-display font-semibold">{s.code}</h3>
          <p className="text-sm font-medium">{s.title}</p>
          <p className="text-sm text-mute">{s.covers}</p>
          <p className="mt-1 flex flex-wrap items-center gap-3">
            <span className={tag}>{s.body}</span>
            <Link href={s.url}>Publisher's site</Link>
          </p>
        </>
      );
    }
    case "certifications": {
      const c = e as Cert;
      return (
        <>
          <h3 className="font-display font-semibold">{c.name}</h3>
          <p className="text-sm text-mute">{c.why}</p>
          <p className="mt-1 flex flex-wrap items-center gap-3">
            <span className={tag}>{c.level}</span>
            <span className="text-xs font-medium text-mute">{c.provider}</span>
            <Link href={c.url}>Official site</Link>
          </p>
          {c.note && <p className="text-xs text-mute">{c.note}</p>}
        </>
      );
    }
    case "competitions": {
      const c = e as Competition;
      return (
        <>
          <h3 className="font-display font-semibold">{c.name}</h3>
          <p className="text-sm text-mute">{c.about}</p>
          <p className="mt-1 flex flex-wrap items-center gap-3">
            <span className="text-xs font-medium text-mute">{c.organiser}</span>
            <Link href={c.url}>Website</Link>
          </p>
        </>
      );
    }
    case "ideas": {
      const i = e as Idea;
      return (
        <>
          <h3 className="font-display font-semibold">{i.title}</h3>
          <p className="text-sm text-mute">{i.summary}</p>
          <p className="mt-1 flex flex-wrap items-center gap-3">
            <span className={tag}>{i.level}</span>
            <span className="text-xs font-medium text-mute">{i.skills}</span>
          </p>
        </>
      );
    }
    case "books": {
      const b = e as Book;
      return (
        <>
          <h3 className="font-display font-semibold">{b.title}</h3>
          <p className="text-sm text-mute">{b.author}</p>
          <p className="mt-1 flex flex-wrap items-center gap-3">
            <span className={tag}>{b.use}</span>
            <span className="text-xs font-medium text-mute">{b.subject}</span>
          </p>
        </>
      );
    }
    case "software": {
      const s = e as Software;
      return (
        <>
          <h3 className="font-display font-semibold">{s.name}</h3>
          <p className="text-sm text-mute">{s.use}</p>
          <p className="mt-1">
            <span className={tag}>{s.license}</span>
          </p>
        </>
      );
    }
  }
}

const titleOf = (e: Entry) =>
  ("code" in e && e.code) || ("name" in e && e.name) || ("title" in e && e.title) || e.id;

/** Branch library from EngiMate 3.0 (F-75 to F-80 style reference). Saved items live in the account. */
export default function LibraryPage({ kind }: { kind: Kind }) {
  const page = PAGES[kind];
  usePageMeta(`${page.title} - EngiMate`, page.hint);
  const [picked, setPicked] = useState("");
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("");
  const [free, setFree] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);

  const branches = useQuery({
    queryKey: ["reference", "branches"],
    queryFn: libraryApi.branches,
    staleTime: 3_600_000,
  });
  const branch = picked || branches.data?.mine || "computer";
  const list = useQuery({
    queryKey: ["reference", kind, branch, search, level, free],
    queryFn: () => libraryApi.list<Entry>(kind, branch, search, level, free),
    enabled: branches.isSuccess || branches.isError,
    placeholderData: (previous) => previous,
  });
  const saved = useItems<Saved>("saved");
  const keyOf = (e: Entry) => `${kind}:${branch}:${e.id}`;
  const savedKeys = new Set(saved.items.map((i) => i.key));
  const rows = (list.data ?? []).filter((e) => !onlySaved || savedKeys.has(keyOf(e)));

  function toggle(e: Entry) {
    const key = keyOf(e);
    const found = saved.items.find((i) => i.key === key);
    if (found) saved.remove.mutate(found.id);
    else saved.save.mutate({ key, data: { kind, branch, id: e.id, title: titleOf(e) } });
  }

  const extract: Row[] = rows.map(
    (e) => Object.fromEntries(Object.entries(e).filter(([k]) => k !== "id")) as Row,
  );
  const options = page.levels?.map((l) => ({ id: l, label: l })) ?? [];

  return (
    <div className="mt-6 space-y-5">
      <Card className="space-y-4">
        <CardHeader icon={page.icon} tone="brand" title={page.title} />
        <p className="text-sm text-mute">{page.hint}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select label="Branch" value={branch} onChange={(e) => setPicked(e.target.value)}>
            {(branches.data?.branches ?? [{ key: branch, name: branch }]).map((b) => (
              <option key={b.key} value={b.key}>
                {b.name}
              </option>
            ))}
          </Select>
          <Input
            label="Search"
            icon="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Type a word"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {options.length > 0 && (
            <Pills
              label="Level"
              value={level}
              onChange={(id) => setLevel(id === level ? "" : id)}
              options={options}
            />
          )}
          {kind === "software" && (
            <Pills
              label="Cost"
              value={free ? "free" : "all"}
              onChange={(id) => setFree(id === "free")}
              options={[
                { id: "all", label: "All" },
                { id: "free", label: "Free only" },
              ]}
            />
          )}
          <Pills
            label="Show"
            value={onlySaved ? "saved" : "all"}
            onChange={(id) => setOnlySaved(id === "saved")}
            options={[
              { id: "all", label: "All" },
              {
                id: "saved",
                label: `Saved (${saved.items.filter((i) => i.data.kind === kind).length})`,
              },
            ]}
          />
          <span className="ml-auto">
            <Extract rows={extract} name={`engimate-${kind}-${branch}`} />
          </span>
        </div>
        <p className="text-xs text-mute">{page.note}</p>
      </Card>

      {list.isError && (
        <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
          We could not load this list. Check your internet and try again.
        </p>
      )}
      {list.isSuccess && rows.length === 0 && (
        <Card>
          <p className="text-sm text-mute">
            {onlySaved
              ? "You have not saved anything here yet."
              : "Nothing matches. Try another word."}
          </p>
        </Card>
      )}
      <ul className="grid gap-4 xl:grid-cols-2">
        {rows.map((e) => {
          const on = savedKeys.has(keyOf(e));
          return (
            <li key={e.id}>
              <Card className="flex h-full items-start gap-3">
                <div className="min-w-0 flex-1 space-y-1">
                  <Body kind={kind} e={e} />
                </div>
                <button
                  type="button"
                  aria-pressed={on}
                  aria-label={`${on ? "Remove" : "Save"} ${titleOf(e)}`}
                  disabled={saved.save.isPending || saved.remove.isPending}
                  onClick={() => toggle(e)}
                  className={cn(
                    "cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold",
                    on ? "bg-brand text-white" : "border border-line text-mute hover:bg-soft",
                  )}
                >
                  {on ? "Saved" : "Save"}
                </button>
              </Card>
            </li>
          );
        })}
      </ul>
      {saved.save.isError && (
        <p role="alert" className="text-sm font-medium text-warn">
          {(saved.save.error as Error).message}
        </p>
      )}
    </div>
  );
}
