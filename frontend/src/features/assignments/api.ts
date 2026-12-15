import { api } from "@/lib/api";

export type Task = {
  _id: string;
  title: string;
  subject?: string;
  notes?: string;
  dueAt: string;
  status: "pending" | "done";
  overdue: boolean;
};
export type TaskInput = Pick<Task, "title" | "subject" | "notes" | "dueAt">;
export type TaskFilter = Task["status"] | "overdue";
export type Notification = {
  _id: string;
  title: string;
  body?: string;
  readAt?: string;
  createdAt: string;
};

export const tasksApi = {
  list: (status?: TaskFilter) =>
    api.request<Task[]>(status ? `/me/tasks?status=${status}` : "/me/tasks"),
  add: (task: TaskInput) => api.request<Task>("/me/tasks", { method: "POST", json: task }),
  update: (id: string, task: TaskInput) =>
    api.request<Task>(`/me/tasks/${id}`, { method: "PATCH", json: task }),
  setStatus: (id: string, status: Task["status"]) =>
    api.request<Task>(`/me/tasks/${id}`, { method: "PATCH", json: { status } }),
  remove: (id: string) => api.request(`/me/tasks/${id}`, { method: "DELETE" }),
  notifications: () => api.request<Notification[]>("/me/notifications"),
  readAll: () => api.request("/me/notifications/read-all", { method: "POST" }),
  read: (id: string) => api.request(`/me/notifications/${id}/read`, { method: "POST" }),
};
