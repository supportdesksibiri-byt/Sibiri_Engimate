import { api } from "@/lib/api";

export type Branch = { _id: string; name: string };
export type Subject = { _id: string; code: string; name: string };

export const teacherApi = {
  branches: () => api.request<Branch[]>("/branches"),
  subjects: (branchId: string, semester: number) =>
    api.request<Subject[]>(`/subjects?branchId=${branchId}&semester=${semester}`),
};
