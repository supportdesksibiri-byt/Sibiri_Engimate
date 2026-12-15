import { badRequest } from "../../lib/errors";

/** Letter grade to grade points, e.g. { O: 10, E: 9 } */
export type Scale = Record<string, number>;
export type Entry = { name: string; credits: number; grade: string };

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Credit-weighted average. Also used for CGPA, over the totals of all semesters. */
export const average = (creditPoints: number, credits: number) =>
  credits ? round2(creditPoints / credits) : 0;

/** SGPA = sum(credits x grade points) / sum(credits). Failed subjects count too. */
export function calculateSgpa(entries: Entry[], scale: Scale) {
  const graded = entries.map((e) => {
    if (!Object.hasOwn(scale, e.grade))
      throw badRequest(`Unknown grade "${e.grade}". Use one of: ${Object.keys(scale).join(", ")}`);
    return { ...e, points: scale[e.grade]! };
  });
  const credits = graded.reduce((n, e) => n + e.credits, 0);
  const creditPoints = graded.reduce((n, e) => n + e.credits * e.points, 0);
  return { entries: graded, credits, creditPoints, sgpa: average(creditPoints, credits) };
}
