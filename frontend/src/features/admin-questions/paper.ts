import type { NewQuestion } from "./api";

/** One question of the form, as typed. */
export type Row = { id: number; number: string; text: string; marks: string; unitId: string };

let nextId = 0;
export const blankRow = (): Row => ({ id: ++nextId, number: "", text: "", marks: "", unitId: "" });

/** The questions to save, or what is wrong with them. Empty rows are ignored. */
export function toQuestions(rows: Row[]): { questions: NewQuestion[] } | { problem: string } {
  const questions: NewQuestion[] = [];
  for (const [i, row] of rows.entries()) {
    const text = row.text.trim();
    if (!text && !row.marks && !row.number.trim()) continue;
    const marks = Number(row.marks);
    if (text.length < 5) return { problem: `Question ${i + 1}: type the question.` };
    if (!Number.isInteger(marks) || marks < 1 || marks > 100)
      return { problem: `Question ${i + 1}: give the marks, a whole number from 1 to 100.` };
    questions.push({
      text,
      marks,
      ...(row.number.trim() && { number: row.number.trim() }),
      ...(row.unitId && { unitId: row.unitId }),
    });
  }
  return questions.length ? { questions } : { problem: "Type at least one question." };
}
