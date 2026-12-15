import data from "./reference.json";

/** The nine branch groups the reference library is written for (from EngiMate 3.0). */
export const REFERENCE_BRANCHES = [
  "mechanical",
  "electrical",
  "electronics",
  "computer",
  "civil",
  "chemical",
  "aerospace",
  "biomedical",
  "instrumentation",
] as const;
export type ReferenceBranch = (typeof REFERENCE_BRANCHES)[number];
export const REFERENCE_KINDS = [
  "standards",
  "certifications",
  "competitions",
  "ideas",
  "books",
  "software",
  "jobs",
  "trends",
] as const;
export type ReferenceKind = (typeof REFERENCE_KINDS)[number];

const BY_FAMILY: Record<string, ReferenceBranch> = {
  computing: "computer",
  "electronics-electrical": "electrical",
  mechanical: "mechanical",
  "civil-earth": "civil",
  "process-life-sciences": "chemical",
};
const BY_CODE: Record<string, ReferenceBranch> = {
  ece: "electronics",
  aeie: "instrumentation",
  instrumentation: "instrumentation",
  aerospace: "aerospace",
  biomedical: "biomedical",
  biotech: "biomedical",
  metallurgy: "mechanical",
};

/** Maps one of our branch codes (and family) to a reference group. */
export function referenceBranchFor(code?: string | null, family?: string | null) {
  if (code && BY_CODE[code]) return BY_CODE[code];
  if (family && BY_FAMILY[family]) return BY_FAMILY[family];
  return null;
}

type Std = { code: string; title: string; covers: string; body: string };
type Cert = { name: string; provider: string; why: string; url: string; note: string };
type Idea = { title: string; summary: string; skills: string };
type Comp = { name: string; organiser: string; url: string; about: string; branches: string[] };
type BranchData = {
  name: string;
  books: { title: string; author: string; subject: string; use: string }[];
  software: { name: string; use: string; license: string }[];
  jobs: { role: string; skills: string[] }[];
  trends: { topic: string; why: string }[];
};
const store = data as unknown as {
  bodies: Record<string, string>;
  standards: Record<string, Std[]>;
  certs: Record<string, Record<string, Cert[]>>;
  ideas: Record<string, Record<string, Idea[]>>;
  competitions: Comp[];
  commonBooks: BranchData["books"];
  branches: Record<string, BranchData>;
};

export const LEVELS = ["Beginner", "Advanced", "Expert"] as const;
export const CERT_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

export const branchName = (key: ReferenceBranch) => store.branches[key]?.name ?? key;

const match = (q: string | undefined, ...text: string[]) =>
  !q || text.join(" ").toLowerCase().includes(q.toLowerCase());

export function library(
  kind: ReferenceKind,
  branch: ReferenceBranch,
  opts: { q?: string; level?: string; free?: boolean },
) {
  const b = store.branches[branch];
  const { q } = opts;
  switch (kind) {
    case "standards":
      return (store.standards[branch] ?? [])
        .filter((s) => match(q, s.code, s.title, s.covers, s.body))
        .map((s) => ({ ...s, url: store.bodies[s.body] ?? null, id: s.code }));
    case "certifications":
      return certs(branch, opts);
    case "competitions":
      return store.competitions
        .filter((c) => c.branches.includes("all") || c.branches.includes(branch))
        .filter((c) => match(q, c.name, c.organiser, c.about))
        .map((c) => ({ ...c, id: c.name }));
    case "ideas":
      return Object.entries(store.ideas[branch] ?? {})
        .filter(([level]) => !opts.level || level === opts.level)
        .flatMap(([level, rows]) => rows.map((r) => ({ ...r, level, id: `${level}:${r.title}` })))
        .filter((r) => match(q, r.title, r.summary, r.skills));
    case "books":
      return [...(b?.books ?? []), ...store.commonBooks]
        .filter((r) => !opts.level || r.use === opts.level)
        .filter((r) => match(q, r.title, r.author, r.subject))
        .map((r) => ({ ...r, id: r.title }));
    case "software":
      return (b?.software ?? [])
        .filter((r) => !opts.free || /^free/i.test(r.license))
        .filter((r) => match(q, r.name, r.use))
        .map((r) => ({ ...r, id: r.name }));
    case "jobs":
      return (b?.jobs ?? [])
        .filter((r) => match(q, r.role, r.skills.join(" ")))
        .map((r) => ({ ...r, id: r.role }));
    case "trends":
      return (b?.trends ?? [])
        .filter((r) => match(q, r.topic, r.why))
        .map((r) => ({ ...r, id: r.topic }));
  }
}

function certs(branch: ReferenceBranch, opts: { q?: string; level?: string }) {
  const rows: (Cert & { level: string; id: string })[] = [];
  for (const group of [store.certs.common ?? {}, store.certs[branch] ?? {}]) {
    for (const [level, list] of Object.entries(group)) {
      if (opts.level && level !== opts.level) continue;
      for (const c of list) {
        if (match(opts.q, c.name, c.provider, c.why)) rows.push({ ...c, level, id: c.name });
      }
    }
  }
  return rows;
}

export const interviewKit = () => ({
  tips: (data as unknown as { tips: string[] }).tips,
  aptitude: (data as unknown as { aptitude: string[] }).aptitude,
});
