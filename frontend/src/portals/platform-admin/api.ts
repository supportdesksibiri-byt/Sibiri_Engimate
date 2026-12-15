import { api } from "@/lib/api";

export type AdminAuditEntry = {
  _id: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  at: string;
  actorName: string;
};

export type AdminOverview = {
  users: {
    total: number;
    students: number;
    teachers: number;
    mentors: number;
    pendingApprovals: number;
    blocked: number;
  };
  content: {
    universities: number;
    regulations: number;
    subjects: number;
    questions: number;
    guides: number;
    publishedGuides: number;
    glossary: number;
    checklist: number;
  };
  community: {
    questions: number;
    reportedQuestions: number;
    reportedAnswers: number;
    totalReports: number;
  };
  recentActivity: AdminAuditEntry[];
};

export const adminOverviewApi = {
  get: () => api.request<AdminOverview>("/admin/overview"),
};
