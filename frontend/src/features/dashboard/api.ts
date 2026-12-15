import { api } from "@/lib/api";

export type SubjectProgress = {
  _id: string;
  name: string;
  total: number;
  done: number;
  percent: number;
};
export type Progress = { syllabusMatched: boolean; subjects: SubjectProgress[] };
export type ChecklistItem = { _id: string; title: string; details?: string; done: boolean };

export const dashboardApi = {
  progress: () => api.request<Progress>("/me/progress"),
  checklist: () => api.request<ChecklistItem[]>("/me/checklist"),
  tick: ({ id, done }: { id: string; done: boolean }) =>
    api.request(`/me/checklist/${id}`, { method: "PUT", json: { done } }),
};
