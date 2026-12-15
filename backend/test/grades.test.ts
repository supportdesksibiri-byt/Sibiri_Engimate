import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app";
import { average, calculateSgpa } from "../src/modules/grades/grades.calc";

const scale = { O: 10, E: 9, A: 8, B: 7, C: 6, D: 5, F: 2 };

describe("SGPA / CGPA", () => {
  it("weights each grade by its credits", () => {
    const result = calculateSgpa(
      [
        { name: "Physics", credits: 4, grade: "O" },
        { name: "Maths", credits: 4, grade: "A" },
        { name: "Lab", credits: 1.5, grade: "E" },
      ],
      scale,
    );
    // (40 + 32 + 13.5) / 9.5
    expect(result).toMatchObject({ credits: 9.5, creditPoints: 85.5, sgpa: 9 });
  });

  it("counts a failed subject and rounds to two places", () => {
    const entries = [
      { name: "a", credits: 3, grade: "F" },
      { name: "b", credits: 3, grade: "O" },
      { name: "c", credits: 1, grade: "B" },
    ];
    expect(calculateSgpa(entries, scale).sgpa).toBe(6.14);
    expect(average(0, 0)).toBe(0);
  });

  it("rejects a grade that is not on the scale", () => {
    for (const grade of ["Z", "CONSTRUCTOR"])
      expect(() => calculateSgpa([{ name: "a", credits: 3, grade }], scale)).toThrow(
        "Unknown grade",
      );
  });

  it("needs a signed-in user", async () => {
    expect((await request(createApp()).get("/api/v1/me/grades")).status).toBe(401);
  });
});
