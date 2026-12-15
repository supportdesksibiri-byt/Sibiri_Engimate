import type { IconName } from "@/components/brand/Icon";
import { SECTIONS } from "./tabs";

export type NavItem = {
  label: string;
  icon: IconName;
  to: string;
  /** shown under the page title */
  hint: string;
  end?: boolean;
};

/** Student sidebar, in groups. */
export const STUDENT_NAV_GROUPS: { title?: string; items: NavItem[] }[] = [
  {
    items: [
      { label: "Home", icon: "home", to: "/student", hint: "Your day at a glance", end: true },
      { label: "This week", icon: "check", to: "/student/week", hint: "What to do next" },
    ],
  },
  {
    title: "Learn",
    items: [
      {
        label: "First-year guide",
        icon: "compass",
        to: "/student/guide",
        hint: "Everything new students ask",
      },
      {
        label: "Syllabus & notes",
        icon: "book",
        to: "/student/syllabus",
        hint: "Units, topics and your progress",
      },
      { label: "AI doubt solver", icon: "chat", to: "/student/ai", hint: "Ask anything" },
      { label: "Mind maps", icon: "nodes", to: "/student/mindmaps", hint: "See a topic as a map" },
      {
        label: "Exams & PYQs",
        icon: "exam",
        to: "/student/exams",
        hint: "Questions from past papers",
      },
      { label: "Labs", icon: "flask", to: "/student/labs", hint: "Get ready for your viva" },
    ],
  },
  {
    title: "Plan",
    items: [
      { label: "Planner", icon: "cal", to: "/student/planner", hint: "Timetable and attendance" },
      {
        label: "Assignments",
        icon: "check",
        to: "/student/assignments",
        hint: "Never miss a deadline",
      },
      { label: "SGPA / CGPA", icon: "chart", to: "/student/grades", hint: "Work out your marks" },
      { label: "Files", icon: "briefcase", to: "/student/files", hint: "Your notes, kept safe" },
    ],
  },
  {
    title: "Grow",
    items: [
      { label: "Writing studio", icon: "pen", to: "/student/studio", hint: "Write it better" },
      { label: "English practice", icon: "mic", to: "/student/english", hint: "Speak with ease" },
      {
        label: "Library",
        icon: "book",
        to: "/student/library",
        hint: "Standards, certificates, ideas",
      },
      { label: "Career", icon: "rocket", to: "/student/career", hint: "Your four-year plan" },
      { label: "Community", icon: "users", to: "/student/community", hint: "Learn together" },
    ],
  },
  {
    title: "Account",
    items: [
      {
        label: "Settings",
        icon: "gear",
        to: "/student/settings",
        hint: "Your details and password",
      },
    ],
  },
];

export const STUDENT_NAV: NavItem[] = STUDENT_NAV_GROUPS.flatMap((group) => group.items);

/** Everything search can jump to: the sidebar and the tabs inside each section. */
export const ALL_PAGES: { label: string; hint: string; to: string }[] = [
  ...STUDENT_NAV,
  ...SECTIONS.flatMap((tabs) => tabs.slice(1)),
];
