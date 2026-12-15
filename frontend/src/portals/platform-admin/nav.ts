import type { IconName } from "@/components/brand/Icon";
import { STUDENT_NAV_GROUPS } from "@/portals/student/nav";

export type AdminNavItem = {
  label: string;
  icon: IconName;
  to: string;
  hint: string;
  end?: boolean;
  badge?: "pendingApprovals" | "totalReports";
};

export const toAdminWorkspacePath = (studentPath: string) =>
  studentPath.replace(/^\/student(?=\/|$)/, "/admin/workspace");

export const toStudentPath = (path: string) =>
  path.replace(/^\/admin\/workspace(?=\/|$)/, "/student");

const STUDENT_SIDEBAR_GROUPS: { title: string; items: AdminNavItem[] }[] = STUDENT_NAV_GROUPS.map(
  (group) => ({
    title: group.title ? `Student · ${group.title}` : "Student · Workspace",
    items: [
      ...group.items.map((item) => ({
        label: item.to === "/student" ? "Student home" : item.label,
        icon: item.icon,
        to: toAdminWorkspacePath(item.to),
        hint: item.hint,
        end: item.end,
      })),
      ...(!group.title
        ? [
            {
              label: "Search",
              icon: "search" as const,
              to: "/admin/workspace/search",
              hint: "Find anything across EngiMate",
            },
            {
              label: "Notifications",
              icon: "bell" as const,
              to: "/admin/workspace/notifications",
              hint: "Reminders and alerts",
            },
          ]
        : []),
    ],
  }),
);

export const ADMIN_NAV_GROUPS: { title?: string; items: AdminNavItem[] }[] = [
  {
    title: "Overview",
    items: [
      {
        label: "Dashboard",
        icon: "home",
        to: "/admin",
        hint: "Platform health, metrics and recent activity",
        end: true,
      },
    ],
  },
  {
    title: "Academics & Content",
    items: [
      {
        label: "Syllabus",
        icon: "book",
        to: "/admin/syllabus",
        hint: "Universities, regulations, subjects and units",
      },
      {
        label: "Question papers",
        icon: "exam",
        to: "/admin/questions",
        hint: "Previous-year exam papers and questions",
      },
      {
        label: "First-year guide",
        icon: "compass",
        to: "/admin/first-year",
        hint: "Guides, glossary terms and checklist",
      },
      {
        label: "Content packs",
        icon: "briefcase",
        to: "/admin/packs",
        hint: "Bulk syllabus & paper imports",
      },
    ],
  },
  {
    title: "People & Safety",
    items: [
      {
        label: "Users & approvals",
        icon: "users",
        to: "/admin/users",
        hint: "Approve teachers and manage accounts",
        badge: "pendingApprovals",
      },
      {
        label: "Community reports",
        icon: "chat",
        to: "/admin/community",
        hint: "Review reported questions and answers",
        badge: "totalReports",
      },
    ],
  },
  {
    title: "Site & SEO",
    items: [
      {
        label: "Landing & SEO",
        icon: "rocket",
        to: "/admin/site",
        hint: "Control hero, media, demo, plans and SEO",
      },
    ],
  },
  ...STUDENT_SIDEBAR_GROUPS,
];

export const ADMIN_NAV: AdminNavItem[] = ADMIN_NAV_GROUPS.flatMap((group) => group.items);
