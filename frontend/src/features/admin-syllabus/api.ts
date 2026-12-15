import { api } from "@/lib/api";

export type Named = { _id: string; name: string };
export type Regulation = Named & { effectiveFrom?: string };
export type Subject = { _id: string; code: string; name: string; branchIds: string[] };
export type NewSubject = {
  regulationId: string;
  code: string;
  name: string;
  semester: number;
  credits?: number;
  type: "theory" | "lab";
  branchIds: string[];
};
type Kind = "regulations" | "subjects" | "units" | "topics";

const post = <T>(path: string, json: unknown) => api.request<T>(path, { method: "POST", json });

export const adminSyllabusApi = {
  universities: () => api.request<Named[]>("/universities"),
  branches: () => api.request<Named[]>("/branches"),
  regulations: (universityId: string) =>
    api.request<Regulation[]>(`/regulations?universityId=${universityId}`),
  subjects: (regulationId: string, branchId: string, semester: number) =>
    api.request<Subject[]>(
      `/admin/subjects?regulationId=${regulationId}&branchId=${branchId}&semester=${semester}`,
    ),
  addRegulation: (universityId: string, name: string, effectiveFrom?: string) =>
    post<Regulation>("/admin/regulations", { universityId, name, effectiveFrom }),
  addSubject: (subject: NewSubject) => post<Subject>("/admin/subjects", subject),
  addUnit: (subjectId: string, number: number, title: string) =>
    post(`/admin/subjects/${subjectId}/units`, { number, title }),
  addTopic: (unitId: string, title: string, order: number) =>
    post(`/admin/units/${unitId}/topics`, { title, order }),
  rename: (kind: Kind, id: string, name: string) =>
    api.request(`/admin/${kind}/${id}`, {
      method: "PATCH",
      json: kind === "subjects" || kind === "regulations" ? { name } : { title: name },
    }),
  update: (kind: Kind, id: string, changes: object) =>
    api.request(`/admin/${kind}/${id}`, { method: "PATCH", json: changes }),
  remove: (kind: Kind, id: string) => api.request(`/admin/${kind}/${id}`, { method: "DELETE" }),
};
