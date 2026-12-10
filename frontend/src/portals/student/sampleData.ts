/**
 * PREVIEW DATA - shown until the backend modules (progress, attendance, planner, coach) exist.
 * Replace each export with a TanStack Query hook as the matching API ships.
 */
export const COACH_ACTIONS = [
  { text: "Finish Maths-I Unit 3: Differential calculus", tag: "Syllabus" },
  { text: "Solve 2018-2023 PYQs for Physics Unit 2", tag: "Exam" },
  { text: "Submit BEE lab record (Experiment 4)", tag: "Deadline" },
  { text: "Attend the next 2 Physics classes", tag: "Attendance" },
  { text: "15 minutes of spoken English practice", tag: "Skill" },
];

export const SUBJECT_PROGRESS = [
  { name: "Mathematics I", p: 58, color: "#6a1b9a" },
  { name: "Engineering Physics", p: 64, color: "#8e24aa" },
  { name: "Basic Electrical Engg.", p: 72, color: "#ffb300" },
  { name: "Programming in C", p: 81, color: "#6a1b9a" },
  { name: "Communicative English", p: 90, color: "#ffb300" },
];

export const ATTENDANCE = [
  { name: "Engineering Physics", p: 71 },
  { name: "Mathematics I", p: 84 },
  { name: "Basic Electrical Engg.", p: 79 },
  { name: "Programming in C", p: 92 },
];

export const TODAY = [
  { time: "09:30", title: "Mathematics I", room: "Room 204 · Lecture" },
  { time: "11:15", title: "Engineering Physics", room: "Room 112 · Lecture" },
  { time: "14:00", title: "BEE Lab", room: "Electrical Lab 2 · Experiment 4" },
  { time: "19:00", title: "Study block: Maths Unit 3", room: "Planned by your coach" },
];

export const DEADLINES = [
  { day: "05", mon: "DEC", title: "BEE lab record", sub: "Experiment 4 · Lab report", hot: true },
  {
    day: "09",
    mon: "DEC",
    title: "C programming assignment 3",
    sub: "Arrays and pointers",
    hot: false,
  },
  { day: "12", mon: "DEC", title: "Physics CA-2 test", sub: "Units 2 and 3", hot: false },
];

export const DOUBT_PROMPTS = [
  "Explain Kirchhoff's laws simply",
  "Rolle's theorem with an example",
  "বাংলায় বোঝাও: pointers in C",
];
