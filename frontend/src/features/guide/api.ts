import { api } from "@/lib/api";

export type GuideSummary = { slug: string; title: string; summary?: string };
export type Guide = GuideSummary & { body: string };
export type Term = { _id: string; term: string; meaning: string };

export const guideApi = {
  guides: () => api.request<GuideSummary[]>("/guides"),
  guide: (slug: string) => api.request<Guide>(`/guides/${encodeURIComponent(slug)}`),
  glossary: () => api.request<Term[]>("/glossary"),
};
