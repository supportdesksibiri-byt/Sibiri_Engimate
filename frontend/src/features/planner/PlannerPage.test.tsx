import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { plannerApi, type Standing } from "./api";
import PlannerPage from "./PlannerPage";

vi.mock("./api", () => ({
  plannerApi: {
    timetable: vi.fn(),
    today: vi.fn(),
    summary: vi.fn(),
    mark: vi.fn(),
    saveTimetable: vi.fn(),
    records: vi.fn(),
    remove: vi.fn(),
  },
}));

const maths: Standing = {
  present: 2,
  absent: 2,
  held: 4,
  percent: 50,
  required: 75,
  below: true,
  canMiss: 0,
  mustAttend: 4,
};
const physics = { day: 1, start: "09:00", end: "10:00", subject: "Physics" };

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <PlannerPage />
    </QueryClientProvider>,
  );

describe("PlannerPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(plannerApi.timetable).mockResolvedValue({ classes: [physics] });
    vi.mocked(plannerApi.today).mockResolvedValue({
      date: "2026-12-07",
      classes: [{ ...physics, status: null }],
    });
    vi.mocked(plannerApi.summary).mockResolvedValue({
      overall: maths,
      subjects: [{ ...maths, subject: "Maths" }],
    });
    vi.mocked(plannerApi.mark).mockResolvedValue({});
    vi.mocked(plannerApi.saveTimetable).mockResolvedValue({ classes: [] });
    vi.mocked(plannerApi.records).mockResolvedValue([
      { _id: "old-class", subject: "Maths", date: "2026-12-06", status: "absent" },
    ]);
    vi.mocked(plannerApi.remove).mockResolvedValue({});
  });

  it("marks a class with one tap", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Present" }));
    await waitFor(() => expect(plannerApi.mark).toHaveBeenCalled());
    expect(vi.mocked(plannerApi.mark).mock.calls[0]![0]).toEqual({
      date: "2026-12-07",
      subject: "Physics",
      start: "09:00",
      status: "present",
    });
  });

  it("warns when attendance is low", async () => {
    renderPage();
    expect(await screen.findAllByText("Attend the next 4 classes to reach 75%")).toHaveLength(2);
  });

  it("filters attendance history and corrects a past record without a start time", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "View records" }));
    await screen.findByLabelText("Attendance for Maths, 2026-12-06");
    fireEvent.change(screen.getByLabelText("Filter by subject"), { target: { value: "Maths" } });
    fireEvent.click(screen.getByRole("button", { name: "Filter records" }));
    await waitFor(() =>
      expect(plannerApi.records).toHaveBeenCalledWith({ subject: "Maths", from: "", to: "" }),
    );
    fireEvent.change(await screen.findByLabelText("Attendance for Maths, 2026-12-06"), {
      target: { value: "present" },
    });
    await waitFor(() =>
      expect(plannerApi.mark).toHaveBeenCalledWith({
        subject: "Maths",
        date: "2026-12-06",
        start: undefined,
        status: "present",
      }),
    );
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const remove = screen.getByRole("button", { name: "Delete attendance for Maths, 2026-12-06" });
    await waitFor(() => expect(remove).toBeEnabled());
    fireEvent.click(remove);
    await waitFor(() => expect(plannerApi.remove).toHaveBeenCalledWith("old-class"));
    confirm.mockRestore();
  });

  it("adds a class and keeps the existing ones", async () => {
    renderPage();
    fireEvent.change(await screen.findByLabelText("Subject"), { target: { value: "Chemistry" } });
    fireEvent.change(screen.getByLabelText("Day"), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText("Starts"), { target: { value: "11:00" } });
    fireEvent.change(screen.getByLabelText("Ends"), { target: { value: "12:00" } });
    fireEvent.click(screen.getByRole("button", { name: "Add class" }));
    await waitFor(() => expect(plannerApi.saveTimetable).toHaveBeenCalled());
    expect(vi.mocked(plannerApi.saveTimetable).mock.calls[0]![0]).toEqual([
      physics,
      { day: 2, start: "11:00", end: "12:00", subject: "Chemistry" },
    ]);
  });

  it("replaces the selected timetable entry instead of adding a second one", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: "Edit Physics on Monday at 09:00" }));
    fireEvent.change(screen.getByLabelText("Room (optional)"), { target: { value: "Lab 2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save class" }));
    await waitFor(() =>
      expect(vi.mocked(plannerApi.saveTimetable).mock.calls[0]?.[0]).toEqual([
        { ...physics, room: "Lab 2" },
      ]),
    );
  });
});
