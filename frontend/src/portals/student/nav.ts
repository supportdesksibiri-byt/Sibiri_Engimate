import type { IconName } from "@/components/brand/Icon";

export type NavItem = { label: string; icon: IconName; to: string; end?: boolean };

/** Student sidebar. Pages without a built feature yet render <ComingSoon/>. */
export const STUDENT_NAV: NavItem[] = [
  { label: "Home", icon: "home", to: "/student", end: true },
  { label: "Syllabus & notes", icon: "book", to: "/student/syllabus" },
  { label: "AI doubt solver", icon: "chat", to: "/student/ai" },
  { label: "Exams & PYQs", icon: "exam", to: "/student/exams" },
  { label: "Labs", icon: "flask", to: "/student/labs" },
  { label: "Planner", icon: "cal", to: "/student/planner" },
  { label: "Writing studio", icon: "pen", to: "/student/studio" },
  { label: "Community", icon: "users", to: "/student/community" },
  { label: "Career", icon: "rocket", to: "/student/career" },
  { label: "Settings", icon: "gear", to: "/student/settings" },
];
