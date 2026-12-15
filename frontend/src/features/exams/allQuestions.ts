import { examsApi, PAGE_SIZE, type Question } from "./api";

/** Every saved paper question of a subject, read page by page. */
export async function allQuestions(subjectId: string) {
  const all: Question[] = [];
  for (let page = 1; page <= 15; page++) {
    const rows = await examsApi.questions(subjectId, {}, page);
    all.push(...rows);
    if (rows.length < PAGE_SIZE) break;
  }
  return all;
}

/** Questions asked with the same words in more than one paper, most frequent first. */
export function repeated(questions: Question[]) {
  const groups = new Map<string, Question[]>();
  for (const q of questions) {
    const key = q.text
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
      .trim();
    groups.set(key, [...(groups.get(key) ?? []), q]);
  }
  return [...groups.values()]
    .map((list) => ({
      text: list[0]!.text,
      marks: list[0]!.marks,
      years: [...new Set(list.map((q) => q.year))].sort((a, b) => b - a),
      times: list.length,
    }))
    .filter((g) => g.times > 1)
    .sort((a, b) => b.times - a.times || b.marks - a.marks);
}
