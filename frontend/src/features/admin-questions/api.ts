import { api } from "@/lib/api";
import type { Question } from "@/features/exams/api";

export type Session = "odd" | "even";
export type AdminSubject = { _id: string; code: string; name: string; semester: number };
export type NewQuestion = { text: string; marks: number; number?: string; unitId?: string };
export type QuestionChanges = Partial<Omit<Question, "_id">>;
export type Paper = {
  subjectId: string;
  year: number;
  session: Session;
  questions: NewQuestion[];
};

export const adminQuestionsApi = {
  subjects: () => api.request<AdminSubject[]>("/admin/subjects"),
  /** One paper has at most 100 questions, so one page is enough. */
  saved: (subjectId: string, year: number, session: Session) =>
    api.request<Question[]>(
      `/subjects/${subjectId}/questions?year=${year}&session=${session}&limit=100`,
    ),
  addPaper: (paper: Paper) =>
    api.request<{ added: number; skipped: number }>("/admin/questions", {
      method: "POST",
      json: paper,
    }),
  update: (id: string, changes: QuestionChanges) =>
    api.request<Question>(`/admin/questions/${id}`, { method: "PATCH", json: changes }),
  remove: (id: string) => api.request(`/admin/questions/${id}`, { method: "DELETE" }),
};
