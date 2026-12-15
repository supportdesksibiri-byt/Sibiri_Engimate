import type { IconName } from "@/components/brand/Icon";

type Field = {
  label: string;
  kind: "text" | "file" | "area" | "choice";
  options?: string[];
};
export type PreviewInfo = {
  title: string;
  about: string;
  icon: IconName;
  form?: { title: string; fields: Field[]; button: string };
  listTitle: string;
  /** [name, small note] */
  items: [string, string][];
  steps: string[];
};

const page = (info: PreviewInfo) => info;

export const PREVIEWS = {
  material: page({
    title: "Study material",
    about: "Unit-wise notes for your subjects.",
    icon: "book",
    listTitle: "Notes by unit",
    items: [
      ["Unit 1: Matrices", "Notes, 12 pages"],
      ["Unit 2: Calculus", "Notes, 18 pages"],
      ["Unit 3: Sequences and series", "Notes, 9 pages"],
    ],
    steps: ["Choose a subject.", "Open a unit.", "Read or download the notes."],
  }),
  playground: page({
    title: "Code playground",
    about: "Write and run C or Python in the browser.",
    icon: "flask",
    form: {
      title: "Your program",
      fields: [
        { label: "Language", kind: "choice", options: ["C", "Python"] },
        { label: "Code", kind: "area" },
        { label: "Input", kind: "text" },
      ],
      button: "Run",
    },
    listTitle: "Practice problems",
    items: [
      ["Swap two numbers", "Easy"],
      ["Reverse an array", "Easy"],
      ["Check a palindrome", "Medium"],
    ],
    steps: ["Write your code.", "Press Run.", "See the output or the error."],
  }),
  manual: page({
    title: "Lab manual explainer",
    about: "Understand an experiment before the lab.",
    icon: "flask",
    form: {
      title: "Your experiment",
      fields: [
        { label: "Experiment name", kind: "text" },
        { label: "Lab manual page", kind: "file" },
      ],
      button: "Explain it",
    },
    listTitle: "You will get",
    items: [
      ["Aim and theory", "In simple words"],
      ["Procedure", "Step by step"],
      ["Precautions", "Common mistakes"],
    ],
    steps: ["Type the experiment name.", "Add the manual page.", "Read the explanation."],
  }),
  converter: page({
    title: "AI note converter",
    about: "Turn long notes into short points and questions.",
    icon: "pen",
    form: {
      title: "Your notes",
      fields: [
        { label: "Paste your notes", kind: "area" },
        { label: "Make", kind: "choice", options: ["Short notes", "Key points", "Quiz"] },
      ],
      button: "Convert",
    },
    listTitle: "Example result",
    items: [
      ["First law of thermodynamics", "Energy is conserved."],
      ["Second law", "Entropy of an isolated system does not fall."],
    ],
    steps: ["Paste the notes.", "Choose what to make.", "Save the result."],
  }),
  helper: page({
    title: "Assignment helper",
    about: "Explains the question and gives an outline, not the answer.",
    icon: "pen",
    form: {
      title: "Your assignment",
      fields: [{ label: "Assignment question", kind: "area" }],
      button: "Explain and outline",
    },
    listTitle: "Example outline",
    items: [
      ["What the question asks", "In one or two lines"],
      ["Points to cover", "Definition, working, example"],
      ["Originality check", "Shows copied-looking parts before you submit"],
    ],
    steps: ["Paste the question.", "Read the outline.", "Write it in your own words."],
  }),
  news: page({
    title: "Tech news",
    about: "News for your branch.",
    icon: "rocket",
    listTitle: "Example headlines",
    items: [
      ["A new programming language release", "Computer Science"],
      ["A new battery design", "Electrical"],
      ["A record long bridge span", "Civil"],
    ],
    steps: ["News is collected for your branch.", "Open a story to read it at its source."],
  }),
  notes: page({
    title: "Shared notes",
    about: "Students share notes; a moderator checks them.",
    icon: "users",
    form: {
      title: "Share your notes",
      fields: [
        { label: "Title", kind: "text" },
        { label: "File", kind: "file" },
      ],
      button: "Send for checking",
    },
    listTitle: "Example notes",
    items: [
      ["Engineering drawing basics", "Semester 1, checked"],
      ["C pointers in two pages", "Semester 2, checked"],
    ],
    steps: ["Upload your notes.", "A moderator checks them.", "Others can download them."],
  }),
  desktop: page({
    title: "Desktop app and plans",
    about: "Use the AI without internet, with a licence.",
    icon: "briefcase",
    form: {
      title: "Activate a licence",
      fields: [{ label: "Licence key", kind: "text" }],
      button: "Activate",
    },
    listTitle: "Plans",
    items: [
      ["Free trial", "7 days"],
      ["Student", "Offline AI on one computer"],
      ["College", "Many seats with one key"],
    ],
    steps: ["Install the app.", "Start the trial or enter a key.", "Work offline and sync later."],
  }),
  packs: page({
    title: "Content packs",
    about: "Add a whole syllabus and its papers in one go.",
    icon: "briefcase",
    form: {
      title: "Import a pack",
      fields: [{ label: "Pack file", kind: "file" }],
      button: "Check and import",
    },
    listTitle: "Example packs",
    items: [
      ["First year, all branches", "Syllabus and papers"],
      ["Computer Science, semester 3", "Syllabus"],
    ],
    steps: ["Choose a pack file.", "Check what will change.", "Import it."],
  }),
} satisfies Record<string, PreviewInfo>;

export type PreviewId = keyof typeof PREVIEWS;
