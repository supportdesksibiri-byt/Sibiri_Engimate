import type { Class } from "./api";

const clean = (text: string) => text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, " ");
const two = (n: number) => String(n).padStart(2, "0");

/** A calendar file with every class repeating each week. Day 1 is Monday. */
export function toIcs(classes: Class[], now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const at = (day: number, time: string) => {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    date.setDate(date.getDate() + (((day % 7) - date.getDay() + 7) % 7));
    return `${date.getFullYear()}${two(date.getMonth() + 1)}${two(date.getDate())}T${time.replace(":", "")}00`;
  };
  const events = classes.flatMap((c, i) => [
    "BEGIN:VEVENT",
    `UID:class-${i}-${c.day}-${c.start.replace(":", "")}@engimate`,
    `DTSTAMP:${stamp}`,
    `DTSTART:${at(c.day, c.start)}`,
    `DTEND:${at(c.day, c.end)}`,
    "RRULE:FREQ=WEEKLY",
    `SUMMARY:${clean(c.subject)}`,
    ...(c.room ? [`LOCATION:${clean(c.room)}`] : []),
    "END:VEVENT",
  ]);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//EngiMate//Timetable//EN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
