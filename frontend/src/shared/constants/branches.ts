export const BRANCH_FAMILIES = [
  "computing",
  "electronics-electrical",
  "mechanical",
  "civil-earth",
  "process-life-sciences",
] as const;
export type BranchFamily = (typeof BRANCH_FAMILIES)[number];

/** Supported branches (SRS 2.4). `code` is the stable id used in content packs. */
export const BRANCHES = [
  { code: "cse", name: "Computer Science & Engineering", family: "computing" },
  { code: "it", name: "Information Technology", family: "computing" },
  { code: "csbs", name: "Computer Science & Business Systems", family: "computing" },
  { code: "aiml", name: "Artificial Intelligence & Machine Learning", family: "computing" },
  { code: "ds", name: "Data Science", family: "computing" },
  { code: "cyber", name: "Cyber Security", family: "computing" },
  { code: "iot", name: "Internet of Things", family: "computing" },
  {
    code: "ece",
    name: "Electronics & Communication Engineering",
    family: "electronics-electrical",
  },
  { code: "ee", name: "Electrical Engineering", family: "electronics-electrical" },
  { code: "eee", name: "Electrical & Electronics Engineering", family: "electronics-electrical" },
  { code: "aeie", name: "Applied Electronics & Instrumentation", family: "electronics-electrical" },
  {
    code: "instrumentation",
    name: "Instrumentation Engineering",
    family: "electronics-electrical",
  },
  { code: "me", name: "Mechanical Engineering", family: "mechanical" },
  { code: "mechatronics", name: "Mechatronics", family: "mechanical" },
  { code: "robotics", name: "Robotics & Automation", family: "mechanical" },
  { code: "automobile", name: "Automobile Engineering", family: "mechanical" },
  { code: "production", name: "Production / Industrial Engineering", family: "mechanical" },
  { code: "aerospace", name: "Aerospace / Aeronautical Engineering", family: "mechanical" },
  { code: "marine", name: "Marine Engineering", family: "mechanical" },
  { code: "ce", name: "Civil Engineering", family: "civil-earth" },
  { code: "environmental", name: "Environmental Engineering", family: "civil-earth" },
  { code: "mining", name: "Mining Engineering", family: "civil-earth" },
  { code: "agri", name: "Agricultural Engineering", family: "civil-earth" },
  { code: "chemical", name: "Chemical Engineering", family: "process-life-sciences" },
  { code: "biotech", name: "Biotechnology", family: "process-life-sciences" },
  { code: "biomedical", name: "Biomedical Engineering", family: "process-life-sciences" },
  { code: "food", name: "Food Technology", family: "process-life-sciences" },
  { code: "petroleum", name: "Petroleum Engineering", family: "process-life-sciences" },
  { code: "textile", name: "Textile Engineering", family: "process-life-sciences" },
  {
    code: "metallurgy",
    name: "Metallurgy / Materials Engineering",
    family: "process-life-sciences",
  },
] as const satisfies ReadonlyArray<{ code: string; name: string; family: BranchFamily }>;

export type BranchCode = (typeof BRANCHES)[number]["code"];
