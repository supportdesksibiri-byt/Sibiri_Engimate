import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { homeFor } from "@/app/roles";
import { examsApi } from "@/features/exams/api";
import { syllabusApi } from "@/features/syllabus/api";
import { teacherApi } from "./api";
import TeacherDashboard from "./TeacherDashboard";

vi.mock("./api", () => ({ teacherApi: { branches: vi.fn(), subjects: vi.fn() } }));
vi.mock("@/features/syllabus/api", () => ({ syllabusApi: { subject: vi.fn() } }));
vi.mock("@/features/exams/api", () => ({
  PAGE_SIZE: 20,
  examsApi: { filters: vi.fn(), questions: vi.fn() },
}));
vi.mock("@/features/auth/AuthProvider", () => ({
  useAuth: () => ({ user: { name: "Anil Sen", email: "anil@t.local" } }),
}));

const show = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <TeacherDashboard />
      </QueryClientProvider>
    </MemoryRouter>,
  );

describe("TeacherDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(teacherApi.branches).mockResolvedValue([{ _id: "cse", name: "CSE" }]);
    vi.mocked(teacherApi.subjects).mockResolvedValue([{ _id: "m", code: "M1", name: "Maths" }]);
    vi.mocked(syllabusApi.subject).mockResolvedValue({
      _id: "m",
      code: "M1",
      name: "Maths",
      units: [{ _id: "u", number: 1, title: "Calculus", topics: [{ _id: "t", title: "Limits" }] }],
    });
    vi.mocked(examsApi.filters).mockResolvedValue({ years: [2023], marks: [5] });
    vi.mocked(examsApi.questions).mockResolvedValue([
      { _id: "q", text: "Define a limit.", marks: 5, year: 2023, session: "odd" },
    ]);
  });

  it("is where a teacher lands after signing in", () => {
    expect(homeFor("teacher")).toBe("/teacher");
  });

  it("shows the syllabus, then the questions without the AI link", async () => {
    show();
    expect(await screen.findByText("Limits")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Previous year questions" }));
    expect(await screen.findByText("Define a limit.")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Ask AI about this" })).not.toBeInTheDocument();
  });

  it("loads another semester", async () => {
    show();
    await screen.findByText("Limits");
    fireEvent.change(screen.getByLabelText("Semester"), { target: { value: "3" } });
    await waitFor(() => expect(teacherApi.subjects).toHaveBeenLastCalledWith("cse", 3));
  });
});
