/** The current date and weekday in India, whatever timezone the server runs in. */
export function todayInIndia(now = new Date()) {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return { date: ist.toISOString().slice(0, 10), day: ist.getUTCDay() || 7 };
}

/**
 * Where a student stands against the attendance rule. Cancelled classes are not counted.
 * `canMiss`: classes they can skip and stay at or above the rule.
 * `mustAttend`: classes in a row needed to get back to it (null if it can never be reached).
 */
export function standing(present: number, absent: number, required: number) {
  const held = present + absent;
  const below = held > 0 && present * 100 < required * held;
  const mustAttend = !below
    ? 0
    : required >= 100
      ? null
      : Math.ceil((required * held - 100 * present) / (100 - required));
  return {
    present,
    absent,
    held,
    // rounded down, so a student just under the rule never sees it as met
    percent: held ? Math.floor((present * 1000) / held) / 10 : null,
    required,
    below,
    canMiss: below || !held ? 0 : Math.floor((present * 100 - required * held) / required),
    mustAttend,
  };
}
