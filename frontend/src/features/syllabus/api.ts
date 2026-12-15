import { api } from "@/lib/api";

export type TopicStatus = "not_started" | "learning" | "done";
export type Topic = {
  _id: string;
  title: string;
  isBridge?: boolean;
  order?: number;
  prerequisiteTopicIds?: string[];
};
export type Unit = { _id: string; number: number; title: string; hours?: number; topics: Topic[] };
export type SubjectTree = {
  _id: string;
  code: string;
  name: string;
  units: Unit[];
  semester?: number;
  credits?: number;
  type?: "theory" | "lab";
  branchIds?: string[];
};
export type SubjectStatus = {
  total: number;
  done: number;
  learning: number;
  percent: number;
  /** only the topics the student has started */
  topics: Record<string, TopicStatus>;
};

export const syllabusApi = {
  subject: (id: string) => api.request<SubjectTree>(`/subjects/${id}`),
  status: (id: string) => api.request<SubjectStatus>(`/me/progress/subjects/${id}`),
  setStatus: ({ topicId, status }: { topicId: string; status: TopicStatus }) =>
    api.request(`/me/progress/topics/${topicId}`, { method: "PUT", json: { status } }),
};
