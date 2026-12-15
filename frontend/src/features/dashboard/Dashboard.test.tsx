import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { tasksApi } from "@/features/assignments/api";
import { plannerApi, type Standing } from "@/features/planner/api";
import { dashboardApi } from "./api";
import { AttendancePanel, ChecklistPanel, DeadlinesPanel, ProgressPanel } from "./cards";

vi.mock("./api", () => ({
  dashboardApi: { progress: vi.fn(), checklist: vi.fn(), tick: vi.fn() },
}));
vi.mock("@/features/assignments/api", () => ({ tasksApi: { list: vi.fn() } }));
vi.mock("@/features/planner/api", () => ({ plannerApi: { summary: vi.fn() } }));

const low: Standing = {
  present: 2,
  absent: 2,
  held: 4,
  percent: 50,
  required: 75,
  below: true,
  canMiss: 0,
  mustAttend: 4,
};
const soon = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000 + 60_000).toISOString();

const show = (ui: React.ReactNode) =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>
    </MemoryRouter>,
  );

describe("Student home page", () => {
  beforeEach(() => vi.clearAllMocks());

  it("warns about the subject with low attendance", async () => {
    vi.mocked(plannerApi.summary).mockResolvedValue({
      overall: low,
      subjects: [{ ...low, subject: "Physics" }],
    });
    show(<AttendancePanel />);
    expect(
      await screen.findByText("Physics: Attend the next 4 classes to reach 75%"),
    ).toBeInTheDocument();
  });

  it("lists only unfinished assignments", async () => {
    vi.mocked(tasksApi.list).mockResolvedValue([
      { _id: "1", title: "Lab record", dueAt: soon, status: "pending", overdue: false },
      { _id: "2", title: "Old essay", dueAt: soon, status: "done", overdue: false },
    ]);
    show(<DeadlinesPanel />);
    expect(await screen.findByText("Lab record")).toBeInTheDocument();
    expect(screen.getByText("Due in 3 days")).toBeInTheDocument();
    expect(screen.queryByText("Old essay")).not.toBeInTheDocument();
  });

  it("asks for branch and semester when no syllabus matches", async () => {
    vi.mocked(dashboardApi.progress).mockResolvedValue({ syllabusMatched: false, subjects: [] });
    show(<ProgressPanel />);
    expect(await screen.findByRole("link", { name: "settings" })).toHaveAttribute(
      "href",
      "/student/settings",
    );
  });

  it("ticks a checklist item", async () => {
    vi.mocked(dashboardApi.checklist).mockResolvedValue([
      { _id: "c1", title: "Get your ID card", done: false },
    ]);
    vi.mocked(dashboardApi.tick).mockResolvedValue({});
    show(<ChecklistPanel />);
    fireEvent.click(await screen.findByRole("checkbox", { name: "Get your ID card" }));
    await waitFor(() => expect(dashboardApi.tick).toHaveBeenCalled());
    expect(vi.mocked(dashboardApi.tick).mock.calls[0]![0]).toEqual({ id: "c1", done: true });
  });
});
