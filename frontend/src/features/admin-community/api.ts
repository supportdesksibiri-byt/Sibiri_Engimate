import type { Author, Kind } from "@/features/community/api";
import { api } from "@/lib/api";

export type ReportedPost = {
  kind: Kind;
  _id: string;
  /** the question's title, also for a reported answer */
  title: string;
  text: string;
  reports: number;
  createdAt: string;
  author: Author;
};

export const moderationApi = {
  reports: () => api.request<ReportedPost[]>("/admin/community/reports"),
  remove: (post: ReportedPost) =>
    api.request(`/admin/community/${post.kind}/${post._id}`, { method: "DELETE" }),
  keep: (post: ReportedPost) =>
    api.request(`/admin/community/${post.kind}/${post._id}/reports`, { method: "DELETE" }),
};
