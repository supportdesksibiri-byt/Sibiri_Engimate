import { api } from "@/lib/api";

export type MapSummary = { _id: string; title: string; updatedAt: string };
export type MindMap = MapSummary & { branches: { title: string; points: string[] }[] };

export const mindMapsApi = {
  list: () => api.request<MapSummary[]>("/me/mindmaps"),
  get: (id: string) => api.request<MindMap>(`/me/mindmaps/${id}`),
  /** takes a while: the AI writes the map */
  create: (topic: string) =>
    api.request<MindMap>("/me/mindmaps", { method: "POST", json: { topic } }),
  update: (id: string, changes: Pick<MindMap, "title" | "branches">) =>
    api.request<MindMap>(`/me/mindmaps/${id}`, { method: "PATCH", json: changes }),
  remove: (id: string) => api.request(`/me/mindmaps/${id}`, { method: "DELETE" }),
};
