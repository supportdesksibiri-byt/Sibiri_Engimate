import { api } from "@/lib/api";

export type Question = {
  _id: string;
  text: string;
  marks: number;
  year: number;
  /** MAKAUT holds an odd (December) and an even (June) semester exam */
  session: "odd" | "even";
  number?: string;
  unitId?: string;
  topicId?: string;
};
export type Filters = { years: number[]; marks: number[] };
export type Search = {
  year?: string;
  session?: string;
  marks?: string;
  unitId?: string;
  topicId?: string;
  q?: string;
};

export const PAGE_SIZE = 20;

export const examsApi = {
  filters: (subjectId: string) => api.request<Filters>(`/subjects/${subjectId}/question-filters`),
  questions: (subjectId: string, search: Search, page: number) => {
    const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
    for (const [key, value] of Object.entries(search)) if (value) params.set(key, value);
    return api.request<Question[]>(`/subjects/${subjectId}/questions?${params}`);
  },
};
