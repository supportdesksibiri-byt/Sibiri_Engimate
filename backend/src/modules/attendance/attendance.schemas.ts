import { z } from "zod";
import { todayInIndia } from "./attendance.calc";

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24-hour time, e.g. 09:30");
const subject = z.string().trim().min(1, "Name the subject").max(80);

const classSchema = z
  .object({
    day: z.number().int().min(1).max(7),
    start: time,
    end: time,
    subject,
    room: z.string().trim().max(40).optional(),
  })
  .refine((c) => c.end > c.start, { path: ["end"], message: "End time must be after start time" });

export const timetableSchema = z.object({
  classes: z
    .array(classSchema)
    .max(80)
    .refine((classes) => {
      const sorted = [...classes].sort((a, b) => a.day - b.day || a.start.localeCompare(b.start));
      return sorted.every((c, i) => {
        const next = sorted[i + 1];
        return !next || next.day !== c.day || next.start >= c.end;
      });
    }, "Two classes overlap"),
});

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the date format YYYY-MM-DD")
  // rejects dates such as 31 February
  .refine((d) => {
    const parsed = new Date(`${d}T00:00:00Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(d);
  }, "That date does not exist");

export const markSchema = z.object({
  subject,
  date: date.refine((d) => d <= todayInIndia().date, "You cannot mark a future class"),
  start: time.optional(),
  status: z.enum(["present", "absent", "cancelled"]),
});

export const recordsQuerySchema = z.object({
  subject: subject.optional(),
  from: date.optional(),
  to: date.optional(),
});
