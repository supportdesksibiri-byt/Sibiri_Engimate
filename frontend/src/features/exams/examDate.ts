/** Whole days from today to a yyyy-mm-dd date. */
export function daysUntil(date: string, now = new Date()) {
  const [y = 0, m = 1, d = 1] = date.split("-").map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.UTC(y, m - 1, d) - today) / 86_400_000);
}
