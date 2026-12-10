import type { IconName } from "@/components/brand/Icon";

/**
 * Product facts taken from the SRS v1.0 (sections 2 and 5). One source for the public site and the
 * student portal so counts and names never drift apart.
 */
export type Module = {
  id: string;
  name: string;
  /** one-word label used on the hero orbit */
  short: string;
  icon: IconName;
  summary: string;
  features: string[];
};

export const MODULES: Module[] = [
  {
    id: "m1",
    name: "Onboarding & orientation",
    short: "Onboarding",
    icon: "home",
    summary:
      "Gets you in, sets up your branch, university and semester, and explains college life in the first week.",
    features: [
      "Sign-up with email code",
      "Secure log-in",
      "Password reset",
      "Student, mentor and admin roles",
      "Branch, university and semester setup",
      "Student profile",
      "What is my branch?",
      "Branch comparison",
      "First-year survival guide",
      "College jargon dictionary",
      "First-year checklist",
      "Public website and contact",
    ],
  },
  {
    id: "m2",
    name: "First-year academics",
    short: "Academics",
    icon: "book",
    summary: "The common first-year syllabus shared by almost every branch.",
    features: [
      "Syllabus viewer with progress",
      "School-to-college bridge course",
      "Unit-wise study material",
      "Formula sheets",
      "Textbook guide",
      "Curated videos",
      "Solved numericals",
      "Engineering graphics helper",
      "Workshop guide",
      "C and Python playground",
    ],
  },
  {
    id: "m3",
    name: "Labs & practicals",
    short: "Labs",
    icon: "flask",
    summary: "Prepare for experiments, vivas and lab records.",
    features: [
      "Lab manual explainer",
      "Virtual lab links",
      "Viva question bank and AI mock viva",
      "Lab record helper",
    ],
  },
  {
    id: "m4",
    name: "Exams & marks",
    short: "Exams",
    icon: "exam",
    summary: "Everything for semester exams, the biggest need of a first-year student.",
    features: [
      "Previous-year question papers",
      "Most-repeated questions",
      "Exam mode with revision plan",
      "AI mock tests",
      "Internal marks tracker",
      "SGPA and CGPA calculator",
      "Backlog guide",
    ],
  },
  {
    id: "m5",
    name: "AI study tools",
    short: "AI tools",
    icon: "chat",
    summary: "Offline-first AI on the desktop, with an optional cloud fallback on the web.",
    features: [
      "AI doubt solver",
      "Photo to answer",
      "Mind maps",
      "Voice lecture notes",
      "AI note converter",
      "Bengali and Hindi answers",
      "Personal learning path",
    ],
  },
  {
    id: "m6",
    name: "Planning & productivity",
    short: "Planner",
    icon: "cal",
    summary: "Keeps a new student organised, the habit that shapes the next four years.",
    features: [
      "Timetable and daily planner",
      "Attendance tracker with 75% alerts",
      "Assignment tracker and reminders",
      "Focus timer",
      "Streaks, XP and badges",
      "Weekly coach",
    ],
  },
  {
    id: "m7",
    name: "Writing studio",
    short: "Writing",
    icon: "pen",
    summary:
      "Assignments, reports and presentations. You write; EngiMate guides, formats and reviews.",
    features: [
      "Assignment helper (explains and outlines)",
      "Report builder",
      "PPT builder",
      "IEEE and APA citations",
      "Grammar and originality check",
      "Templates library",
    ],
  },
  {
    id: "m8",
    name: "Skills & projects",
    short: "Skills",
    icon: "rocket",
    summary: "Build real skills from the first year instead of starting from zero in year three.",
    features: [
      "Spoken English practice",
      "Branch starter-skill tracks",
      "Simulation software guide",
      "Project ideas",
      "Project Gantt planner",
      "GitHub collaboration",
      "Free certification finder",
      "Aptitude basics",
      "Computer basics and typing",
    ],
  },
  {
    id: "m9",
    name: "Community & mentorship",
    short: "Community",
    icon: "users",
    summary: "Notes and help from seniors.",
    features: [
      "Notes sharing with moderation",
      "Ask a senior",
      "Discussion forum",
      "Study groups and team finder",
    ],
  },
  {
    id: "m10",
    name: "Career & placement",
    short: "Career",
    icon: "briefcase",
    summary: "A career guide from the first year for every branch, not only software jobs.",
    features: [
      "Career roadmap by branch",
      "Trending jobs",
      "Placement tracker",
      "Resume and portfolio builder",
      "Hackathons and clubs",
      "Branch tech news",
      "Scholarship and internship alerts",
    ],
  },
  {
    id: "m11",
    name: "Wellbeing",
    short: "Wellbeing",
    icon: "heart",
    summary: "First year is also emotional: homesickness, hostel life and pressure.",
    features: ["Wellbeing corner with helplines"],
  },
  {
    id: "m12",
    name: "Platform services",
    short: "Platform",
    icon: "gear",
    summary: "Shared services that make every module work on web and desktop.",
    features: [
      "Offline AI engine and sync",
      "Licensing",
      "Export your data",
      "Notifications centre",
      "Search",
      "Admin console and content packs",
    ],
  },
];

export const FEATURE_COUNT = MODULES.reduce((n, m) => n + m.features.length, 0);

export const BRANCH_FAMILIES = [
  {
    name: "Computing",
    branches: ["CSE", "IT", "CSBS", "AI & ML", "Data Science", "Cyber Security", "IoT"],
  },
  {
    name: "Electronics & Electrical",
    branches: ["ECE", "EE", "EEE", "Applied Electronics & Instrumentation", "Instrumentation"],
  },
  {
    name: "Mechanical family",
    branches: [
      "Mechanical",
      "Mechatronics",
      "Robotics & Automation",
      "Automobile",
      "Production / Industrial",
      "Aerospace / Aeronautical",
      "Marine",
    ],
  },
  { name: "Civil & Earth", branches: ["Civil", "Environmental", "Mining", "Agricultural"] },
  {
    name: "Process & Life Sciences",
    branches: [
      "Chemical",
      "Biotechnology",
      "Biomedical",
      "Food Technology",
      "Petroleum",
      "Textile",
      "Metallurgy / Materials",
    ],
  },
];

export const BRANCH_COUNT = BRANCH_FAMILIES.reduce((n, f) => n + f.branches.length, 0);

export const COMMON_SUBJECTS = [
  "Mathematics I & II",
  "Engineering Physics",
  "Engineering Chemistry",
  "Basic Electrical Engineering",
  "Programming (C / Python)",
  "Engineering Graphics & Design",
  "Workshop Practices",
  "Communicative English",
  "Environmental Science",
  "Basic Electronics / Mechanics",
];

export const FAQS = [
  {
    q: "Is EngiMate free?",
    a: "There is a free plan with syllabus progress, previous-year papers, the CGPA calculator, attendance, planner and a limited number of AI questions. Student Pro adds offline desktop AI, voice notes, spoken English and the full writing studio. Prices will be announced.",
  },
  {
    q: "Which university and year is it for?",
    a: "The first release is for first-year students of MAKAUT-affiliated colleges in West Bengal, in every branch. More universities and the second to fourth year follow in later phases.",
  },
  {
    q: "Does it really work without internet?",
    a: "The desktop app does: its core features work offline, except sign-up, sync and live feeds. It supports Windows 10/11, macOS 12+ and Ubuntu 22.04+, with 4 GB RAM minimum and 8 GB recommended for local AI. The website needs a connection.",
  },
  {
    q: "Will EngiMate write my assignments?",
    a: "No. It explains the question, suggests an outline, formats your work and checks grammar and citations. The writing is yours.",
  },
  {
    q: "Which languages are supported?",
    a: "English first, with Bengali and Hindi for guides and AI answers.",
  },
  {
    q: "Is there a mobile app?",
    a: "The website works in mobile browsers. A native mobile app is planned for a later phase.",
  },
  {
    q: "Is the attendance tracker my official record?",
    a: "No. It is your personal tracker to help you stay above 75%. Your college's records are the official ones.",
  },
];
