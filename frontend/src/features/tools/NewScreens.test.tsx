import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { repeated } from "@/features/exams/allQuestions";
import type { Question } from "@/features/exams/api";
import { daysUntil } from "@/features/exams/examDate";
import { weekPlan } from "@/features/coach/plan";
import { toIcs } from "@/features/planner/ics";
import PreviewPage from "@/features/preview/PreviewPage";
import { PREVIEWS, type PreviewId } from "@/features/preview/previews";

const q = (text: string, year: number): Question => ({
  _id: `${text}${year}`,
  text,
  marks: 5,
  year,
  session: "odd",
});

describe("new screens", () => {
  it("finds questions repeated across years", () => {
    const found = repeated([
      q("State Ohm's law.", 2023),
      q("state ohm's law", 2024),
      q("Other", 2024),
    ]);
    expect(found).toEqual([{ text: "State Ohm's law.", marks: 5, years: [2024, 2023], times: 2 }]);
  });

  it("counts the days to an exam", () => {
    expect(daysUntil("2026-12-20", new Date(2026, 11, 13, 23, 0))).toBe(7);
  });

  it("puts late work and low attendance in the week's plan", () => {
    const plan = weekPlan(
      [
        {
          _id: "t",
          title: "Lab report",
          dueAt: "2026-12-01T00:00:00Z",
          status: "pending",
          overdue: true,
        },
      ],
      [
        {
          subject: "Physics",
          present: 1,
          absent: 2,
          held: 3,
          percent: 33,
          required: 75,
          below: true,
          canMiss: 0,
          mustAttend: 5,
        },
      ],
      [],
      Date.parse("2026-12-13T00:00:00Z"),
    );
    expect(plan.map((p) => p.title)).toEqual(['Finish "Lab report"', "Attend every Physics class"]);
  });

  it("writes a weekly calendar file", () => {
    // 13 December 2026 is a Sunday, so Monday's class starts on the 14th
    const ics = toIcs(
      [{ day: 1, start: "09:00", end: "10:00", subject: "Maths, I" }],
      new Date(2026, 11, 13),
    );
    expect(ics).toContain("DTSTART:20261214T090000");
    expect(ics).toContain("SUMMARY:Maths\\, I");
    expect(ics).toContain("RRULE:FREQ=WEEKLY");
  });

  it.each(Object.keys(PREVIEWS) as PreviewId[])("labels %s as not working yet", (id) => {
    render(<PreviewPage id={id} />);
    expect(screen.getByText(/not working yet/)).toBeInTheDocument();
    for (const button of screen.queryAllByRole("button")) expect(button).toBeDisabled();
  });
});
