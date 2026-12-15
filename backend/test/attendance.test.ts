import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { standing, todayInIndia } from "../src/modules/attendance/attendance.calc";
import { markSchema, timetableSchema } from "../src/modules/attendance/attendance.schemas";

describe("attendance", () => {
  it("says how many classes can be missed", () => {
    expect(standing(18, 2, 75)).toMatchObject({ percent: 90, below: false, canMiss: 4 });
    expect(standing(3, 1, 75)).toMatchObject({ percent: 75, below: false, canMiss: 0 });
  });

  it("says how many classes are needed to recover", () => {
    // 5/10: after 10 more it is 15/20 = 75%
    expect(standing(5, 5, 75)).toMatchObject({ below: true, canMiss: 0, mustAttend: 10 });
    expect(standing(5, 5, 100).mustAttend).toBeNull();
    expect(standing(0, 0, 75)).toMatchObject({ percent: null, below: false, mustAttend: 0 });
  });

  it("uses the date in India", () => {
    // 20:00 UTC on Sunday is already Monday in India
    expect(todayInIndia(new Date("2026-12-06T20:00:00Z"))).toEqual({ date: "2026-12-07", day: 1 });
  });

  it("rejects future and impossible dates", () => {
    const mark = (date: string) =>
      markSchema.safeParse({ subject: "Physics", date, status: "present" }).success;
    expect(mark("2026-01-15")).toBe(true);
    expect(mark("2999-01-01")).toBe(false);
    expect(mark("2026-02-31")).toBe(false);
    expect(mark("2026-13-01")).toBe(false);
  });

  it("rejects overlapping classes", () => {
    const week = (secondStart: string) => ({
      classes: [
        { day: 1, start: "09:00", end: "10:00", subject: "Physics" },
        { day: 1, start: secondStart, end: "11:00", subject: "Maths" },
      ],
    });
    expect(timetableSchema.safeParse(week("10:00")).success).toBe(true);
    expect(timetableSchema.safeParse(week("09:30")).success).toBe(false);
  });

  it("needs a signed-in user", async () => {
    const app = createApp();
    for (const path of ["/api/v1/me/timetable", "/api/v1/me/attendance/summary"])
      expect((await request(app).get(path)).status).toBe(401);
  });
});
