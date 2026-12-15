import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { reminderFor } from "../src/modules/tasks/reminders";

const now = new Date("2027-01-10T12:00:00Z");
const inHours = (h: number) => new Date(now.getTime() + h * 3600 * 1000);

describe("assignment reminders", () => {
  it("picks the 3 day, 1 day or 2 hour reminder", () => {
    expect(reminderFor(inHours(100), now)).toBeUndefined();
    expect(reminderFor(inHours(72), now)).toBe(72);
    expect(reminderFor(inHours(30), now)).toBe(72);
    expect(reminderFor(inHours(24), now)).toBe(24);
    expect(reminderFor(inHours(1), now)).toBe(2);
  });

  it("sends nothing once the deadline has passed", () => {
    expect(reminderFor(inHours(0), now)).toBeUndefined();
    expect(reminderFor(inHours(-5), now)).toBeUndefined();
  });

  it("needs a signed-in user", async () => {
    const app = createApp();
    for (const path of ["/api/v1/me/tasks", "/api/v1/me/notifications"])
      expect((await request(app).get(path)).status).toBe(401);
  });
});
