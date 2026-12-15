import { api } from "@/lib/api";

/** Letter grade to grade points, e.g. { O: 10, E: 9 } */
export type Scale = Record<string, number>;
export type Entry = { name: string; credits: number; grade: string };
export type Semester = { semester: number; sgpa: number; credits: number; entries: Entry[] };
export type Results = { cgpa: number; credits: number; semesters: Semester[] };

export const gradesApi = {
  scale: () => api.request<Scale>("/me/grades/scale"),
  results: () => api.request<Results>("/me/grades"),
  calculate: (entries: Entry[]) =>
    api.request<Omit<Semester, "semester">>("/me/grades/calculate", {
      method: "POST",
      json: { entries },
    }),
  save: ({ semester, entries }: { semester: number; entries: Entry[] }) =>
    api.request<Semester>(`/me/grades/semesters/${semester}`, { method: "PUT", json: { entries } }),
  remove: (semester: number) =>
    api.request(`/me/grades/semesters/${semester}`, { method: "DELETE" }),
};
