export type Tab = { to: string; label: string; hint: string };

/** Pages that sit under one sidebar entry, shown as tabs above the page. The first is that entry. */
export const SECTIONS: Tab[][] = [
  [
    { to: "/student/syllabus", label: "Syllabus", hint: "Units, topics and progress" },
    { to: "/student/syllabus/material", label: "Study material", hint: "Unit-wise notes" },
    { to: "/student/syllabus/formulas", label: "Formula sheets", hint: "Quick revision" },
    { to: "/student/syllabus/bridge", label: "Bridge course", hint: "School topics to revise" },
  ],
  [
    { to: "/student/exams", label: "Questions", hint: "Past paper questions" },
    { to: "/student/exams/mode", label: "Exam mode", hint: "Revision plan and countdown" },
    { to: "/student/exams/mock", label: "Mock test", hint: "Timed practice paper" },
    { to: "/student/exams/repeated", label: "Repeated", hint: "What papers ask most" },
  ],
  [
    { to: "/student/labs", label: "Viva", hint: "Viva practice" },
    { to: "/student/labs/manual", label: "Manual explainer", hint: "Understand an experiment" },
    { to: "/student/labs/code", label: "Code playground", hint: "Run C and Python" },
  ],
  [
    { to: "/student/files", label: "My files", hint: "Your notes" },
    { to: "/student/files/voice", label: "Voice notes", hint: "Speak your notes" },
    { to: "/student/files/convert", label: "Note converter", hint: "Short notes and quiz" },
  ],
  [
    { to: "/student/studio", label: "Grammar check", hint: "Check your writing" },
    { to: "/student/studio/helper", label: "Assignment helper", hint: "Explain and outline" },
    { to: "/student/studio/report", label: "Report builder", hint: "Write a report" },
    { to: "/student/studio/slides", label: "Slide builder", hint: "PPT presentation" },
  ],
  [
    { to: "/student/career", label: "Roadmap", hint: "Your four-year plan" },
    { to: "/student/career/skills", label: "Skill tracks", hint: "First skills to learn" },
    { to: "/student/career/branches", label: "Branch guide", hint: "What is my branch" },
    { to: "/student/career/news", label: "Tech news", hint: "News for your branch" },
  ],
  [
    { to: "/student/library", label: "Standards", hint: "Standards and codes" },
    {
      to: "/student/library/certifications",
      label: "Certifications",
      hint: "Certificates for your branch",
    },
    { to: "/student/library/competitions", label: "Competitions", hint: "Hackathons and contests" },
    { to: "/student/library/ideas", label: "Project ideas", hint: "Ideas by level" },
    { to: "/student/library/books", label: "Books", hint: "Textbooks for your branch" },
    { to: "/student/library/software", label: "Software", hint: "Simulation and design tools" },
  ],
  [
    { to: "/student/community", label: "Ask and answer", hint: "Questions and answers" },
    { to: "/student/community/notes", label: "Shared notes", hint: "Notes sharing" },
  ],
  [
    { to: "/student/settings", label: "My details", hint: "Settings and password" },
    { to: "/student/setup", label: "Setup steps", hint: "Branch and semester" },
    { to: "/student/desktop", label: "Desktop and plans", hint: "Offline app and licence" },
  ],
];
