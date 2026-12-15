import { api } from "@/lib/api";

export type Class = { day: number; start: string; end: string; subject: string; room?: string };
export type Status = "present" | "absent" | "cancelled";
export type Today = { date: string; classes: (Class & { status: Status | null })[] };
export type Standing = {
  present: number;
  absent: number;
  held: number;
  percent: number | null;
  required: number;
  below: boolean;
  canMiss: number;
  mustAttend: number | null;
};
export type Summary = { overall: Standing; subjects: (Standing & { subject: string })[] };
export type AttendanceRecord = {
  _id: string;
  date: string;
  subject: string;
  start?: string;
  status: Status;
};
export type AttendanceFilters = { subject?: string; from?: string; to?: string };

export const plannerApi = {
  timetable: () => api.request<{ classes: Class[] }>("/me/timetable"),
  saveTimetable: (classes: Class[]) =>
    api.request<{ classes: Class[] }>("/me/timetable", { method: "PUT", json: { classes } }),
  today: () => api.request<Today>("/me/timetable/today"),
  mark: (mark: { date: string; subject: string; start?: string; status: Status }) =>
    api.request("/me/attendance", { method: "PUT", json: mark }),
  summary: () => api.request<Summary>("/me/attendance/summary"),
  records: (filters: AttendanceFilters) => {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
    return api.request<AttendanceRecord[]>(`/me/attendance?${params}`);
  },
  remove: (id: string) => api.request(`/me/attendance/${id}`, { method: "DELETE" }),
};
