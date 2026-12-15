import { api } from "@/lib/api";

export const TOPICS = [
  "Mathematics",
  "Physics",
  "Programming",
  "Labs",
  "Exams",
  "Placements",
] as const;
export type Topic = (typeof TOPICS)[number];
export type View = "new" | "top" | "open" | "mine";
export type Kind = "questions" | "answers";

export type Author = { name: string; about: string };
type Post = {
  _id: string;
  createdAt: string;
  author: Author;
  votes: number;
  voted: boolean;
  reported: boolean;
  mine: boolean;
};
export type Question = Post & {
  title: string;
  details: string;
  topic: Topic;
  answerCount: number;
};
export type Answer = Post & { text: string; accepted: boolean };
export type NewQuestion = { title: string; details: string; topic: Topic };

export const communityApi = {
  list: (view: View, topic: Topic | "", q: string, page: number) => {
    const params = new URLSearchParams({ view, page: String(page) });
    if (topic) params.set("topic", topic);
    if (q) params.set("q", q);
    return api.request<{ items: Question[]; hasMore: boolean }>(`/community/questions?${params}`);
  },
  ask: (question: NewQuestion) =>
    api.request("/community/questions", { method: "POST", json: question }),
  answers: (questionId: string) =>
    api.request<Answer[]>(`/community/questions/${questionId}/answers`),
  answer: (questionId: string, text: string) =>
    api.request(`/community/questions/${questionId}/answers`, { method: "POST", json: { text } }),
  accept: (questionId: string, answerId: string | null) =>
    api.request(`/community/questions/${questionId}/accepted`, {
      method: "PUT",
      json: { answerId },
    }),
  vote: (kind: Kind, id: string, voted: boolean) =>
    api.request(`/community/${kind}/${id}/vote`, { method: "PUT", json: { voted } }),
  report: (kind: Kind, id: string) =>
    api.request(`/community/${kind}/${id}/report`, { method: "POST" }),
  remove: (kind: Kind, id: string) => api.request(`/community/${kind}/${id}`, { method: "DELETE" }),
};
