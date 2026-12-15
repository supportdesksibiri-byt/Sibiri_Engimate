import { api } from "@/lib/api";

export const KINDS = [
  "standards",
  "certifications",
  "competitions",
  "ideas",
  "books",
  "software",
] as const;
export type Kind = (typeof KINDS)[number];

export type Standard = {
  id: string;
  code: string;
  title: string;
  covers: string;
  body: string;
  url: string | null;
};
export type Cert = {
  id: string;
  name: string;
  provider: string;
  why: string;
  url: string;
  note: string;
  level: string;
};
export type Competition = {
  id: string;
  name: string;
  organiser: string;
  url: string;
  about: string;
};
export type Idea = { id: string; title: string; summary: string; skills: string; level: string };
export type Book = { id: string; title: string; author: string; subject: string; use: string };
export type Software = { id: string; name: string; use: string; license: string };
export type Entry = Standard | Cert | Competition | Idea | Book | Software;

export type BranchList = { mine: string | null; branches: { key: string; name: string }[] };

export const libraryApi = {
  branches: () => api.request<BranchList>("/reference/branches"),
  list: <T extends Entry>(kind: Kind, branch: string, q: string, level: string, free: boolean) => {
    const params = new URLSearchParams();
    if (branch) params.set("branch", branch);
    if (q) params.set("q", q);
    if (level) params.set("level", level);
    if (free) params.set("free", "1");
    return api.request<T[]>(`/reference/${kind}?${params}`);
  },
};
