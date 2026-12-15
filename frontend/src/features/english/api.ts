import { api } from "@/lib/api";

export type Prompt = { id: string; level: "easy" | "medium" | "hard"; task: string };
export type AttemptSummary = { _id: string; task: string; score: number; createdAt: string };
export type Attempt = AttemptSummary & {
  answer: string;
  corrected: string;
  mistakes: { wrong: string; right: string; why?: string }[];
  tips: string[];
};

export const englishApi = {
  prompts: () => api.request<Prompt[]>("/me/english/prompts"),
  list: () => api.request<AttemptSummary[]>("/me/english/attempts"),
  get: (id: string) => api.request<Attempt>(`/me/english/attempts/${id}`),
  /** takes a while: the AI reads the answer */
  check: (answer: { promptId: string; answer: string }) =>
    api.request<Attempt>("/me/english/attempts", { method: "POST", json: answer }),
  remove: (id: string) => api.request(`/me/english/attempts/${id}`, { method: "DELETE" }),
};
