import { api } from "@/lib/api";
import type { Role } from "@/shared";

export type AdminUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  roleApproved?: boolean;
  isVerified?: boolean;
  blockedAt?: string | null;
  blockedReason?: string | null;
  deletedAt?: string | null;
  teacherProfile?: { institution?: string; department?: string };
  semester?: number | null;
  semesterOther?: string | null;
  branchId?: { _id: string; name: string; code?: string } | string | null;
  branchOther?: string | null;
  universityId?: { _id: string; name: string; code?: string } | string | null;
  createdAt: string;
  lastLoginAt?: string | null;
};

export type StatusFilter = "" | "pending" | "active" | "suspended" | "archived";

export type NewTeacher = {
  name: string;
  email: string;
  password: string;
  department?: string;
  institution?: string;
};

export const PAGE_SIZE = 20;

function filterParams(q: string, status: StatusFilter, role?: Role) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("status", status);
  if (role) params.set("role", role);
  return params;
}

export const adminUsersApi = {
  list: (q: string, status: StatusFilter, page: number, role?: Role) => {
    const params = filterParams(q, status, role);
    params.set("page", String(page));
    params.set("limit", String(PAGE_SIZE));
    return api.request<AdminUser[]>(`/admin/users?${params}`);
  },
  exportCsv: async (q: string, status: StatusFilter, role?: Role) => {
    const params = filterParams(q, status, role);
    const qs = params.toString();
    const res = await api.stream(`/admin/users/export${qs ? `?${qs}` : ""}`);
    return res.blob();
  },
  addTeacher: (teacher: NewTeacher) =>
    api.request("/admin/users/teachers", { method: "POST", json: teacher }),
  approve: (id: string) => api.request(`/admin/users/${id}/approve`, { method: "POST" }),
  unsuspend: (id: string) => api.request(`/admin/users/${id}/unsuspend`, { method: "POST" }),
  archive: (id: string) => api.request(`/admin/users/${id}/archive`, { method: "POST" }),
  restore: (id: string) => api.request(`/admin/users/${id}/restore`, { method: "POST" }),
  /** both need a reason */
  stop: (id: string, action: "suspend" | "reject", reason: string) =>
    api.request(`/admin/users/${id}/${action}`, { method: "POST", json: { reason } }),
};
