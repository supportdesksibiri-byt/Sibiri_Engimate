import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { tasksApi } from "./api";
import AssignmentsPage from "./AssignmentsPage";
import { dueLabel } from "./dueLabel";
import { NotificationBell } from "./NotificationBell";

vi.mock("./api", () => ({
  tasksApi: {
    list: vi.fn(),
    add: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    remove: vi.fn(),
    notifications: vi.fn(),
    readAll: vi.fn(),
    read: vi.fn(),
  },
}));

const show = (ui: ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );

const report = {
  _id: "1",
  title: "Lab report",
  dueAt: "2020-01-01T10:00:00Z",
  status: "pending" as const,
  overdue: true,
};

describe("assignments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(tasksApi.list).mockResolvedValue([report]);
    vi.mocked(tasksApi.setStatus).mockResolvedValue({ ...report, status: "done" });
    vi.mocked(tasksApi.add).mockResolvedValue(report);
    vi.mocked(tasksApi.update).mockResolvedValue(report);
    vi.mocked(tasksApi.readAll).mockResolvedValue({});
    vi.mocked(tasksApi.read).mockResolvedValue({});
    vi.mocked(tasksApi.notifications).mockResolvedValue([
      { _id: "n1", title: "Due within 1 day: Lab report", createdAt: "2026-12-01T00:00:00Z" },
    ]);
  });

  it("describes how far away a deadline is", () => {
    const now = Date.parse("2027-01-01T00:00:00Z");
    const at = (iso: string) => dueLabel(iso, now);
    expect(at("2026-12-31T23:00:00Z")).toEqual({ text: "Overdue", urgent: true });
    expect(at("2027-01-01T05:30:00Z")).toEqual({ text: "Due in 5 hours", urgent: true });
    expect(at("2027-01-02T00:00:00Z")).toEqual({ text: "Due in 1 day", urgent: false });
  });

  it("shows overdue work and ticks it off", async () => {
    show(<AssignmentsPage />);
    expect(await screen.findByText("1 assignment is overdue.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: 'Mark "Lab report" as done' }));
    await waitFor(() => expect(tasksApi.setStatus).toHaveBeenCalledWith("1", "done"));
  });

  it("will not add without a deadline", async () => {
    show(<AssignmentsPage />);
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Essay" } });
    fireEvent.click(screen.getByRole("button", { name: "Add assignment" }));
    expect(screen.getByText("Enter a title and a deadline.")).toBeInTheDocument();
    expect(tasksApi.add).not.toHaveBeenCalled();
  });

  it("filters overdue assignments through the API and updates an existing assignment", async () => {
    show(<AssignmentsPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Overdue" }));
    await waitFor(() => expect(tasksApi.list).toHaveBeenLastCalledWith("overdue"));
    fireEvent.click(await screen.findByRole("button", { name: 'Edit "Lab report"' }));
    fireEvent.change(screen.getByLabelText("Notes (optional)"), {
      target: { value: "Include the circuit diagram" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(tasksApi.update).toHaveBeenCalledWith(
        "1",
        expect.objectContaining({ dueAt: report.dueAt, notes: "Include the circuit diagram" }),
      ),
    );
  });

  it("counts unread reminders on the bell and marks them read", async () => {
    show(<NotificationBell />);
    fireEvent.click(await screen.findByRole("button", { name: "Notifications, 1 unread" }));
    expect(screen.getByText("Due within 1 day: Lab report")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mark all read" }));
    await waitFor(() => expect(tasksApi.readAll).toHaveBeenCalled());
  });

  it("marks a single reminder without clearing the others", async () => {
    show(<NotificationBell />);
    fireEvent.click(await screen.findByRole("button", { name: "Notifications, 1 unread" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Mark Due within 1 day: Lab report as read" }),
    );
    await waitFor(() => expect(tasksApi.read).toHaveBeenCalledWith("n1"));
    expect(tasksApi.readAll).not.toHaveBeenCalled();
  });
});
