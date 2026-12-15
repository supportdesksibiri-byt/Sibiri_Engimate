import type { Entry, Scale } from "./api";

/** One line of the form, as typed. */
export type Row = { id: number; name: string; credits: string; grade: string };

const validCredits = (text: string) => {
  const n = Number(text);
  return n >= 0.5 && n <= 20 ? n : null;
};

/**
 * SGPA = sum(credits x grade points) / sum(credits), for the lines filled in so far.
 * A preview while typing; the server calculates the saved value with the same rule.
 */
export function previewSgpa(rows: Row[], scale: Scale) {
  let credits = 0;
  let points = 0;
  for (const row of rows) {
    const c = validCredits(row.credits);
    const g = scale[row.grade];
    if (c === null || g === undefined) continue;
    credits += c;
    points += c * g;
  }
  return credits
    ? { credits, sgpa: Math.round((points / credits + Number.EPSILON) * 100) / 100 }
    : null;
}

/** The lines to save, or what is wrong with them. Empty lines are ignored. */
export function toEntries(rows: Row[]): { entries: Entry[] } | { problem: string } {
  const used = rows.filter((r) => r.name.trim() || r.credits || r.grade);
  if (!used.length) return { problem: "Add at least one subject." };
  const entries: Entry[] = [];
  for (const row of used) {
    const name = row.name.trim();
    const credits = validCredits(row.credits);
    if (!name || credits === null || !row.grade)
      return { problem: "Each subject needs a name, credits (0.5 to 20) and a grade." };
    entries.push({ name, credits, grade: row.grade });
  }
  return { entries };
}
