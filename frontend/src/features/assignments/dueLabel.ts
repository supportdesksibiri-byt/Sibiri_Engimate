const HOUR = 60 * 60 * 1000;

const count = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/** How far away a deadline is, in words. `urgent` marks overdue work and the last 24 hours. */
export function dueLabel(dueAt: string, now = Date.now()) {
  const left = new Date(dueAt).getTime() - now;
  if (left < 0) return { text: "Overdue", urgent: true };
  if (left < HOUR) return { text: "Due in less than an hour", urgent: true };
  if (left < 24 * HOUR)
    return { text: `Due in ${count(Math.floor(left / HOUR), "hour")}`, urgent: true };
  return { text: `Due in ${count(Math.floor(left / (24 * HOUR)), "day")}`, urgent: false };
}
