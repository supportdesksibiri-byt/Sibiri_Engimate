import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dashboardApi } from "@/features/dashboard/api";
import { syllabusApi } from "./api";
import SyllabusPage from "./SyllabusPage";

vi.mock("./api", () => ({
  syllabusApi: { subject: vi.fn(), status: vi.fn(), setStatus: vi.fn() },
}));
vi.mock("@/features/dashboard/api", () => ({ dashboardApi: { progress: vi.fn() } }));

const subject = (_id: string, name: string) => ({ _id, name, total: 2, done: 1, percent: 50 });

const show = (url = "/student/syllabus") =>
  render(
    <MemoryRouter initialEntries={[url]}>
      <QueryClientProvider client={new QueryClient()}>
        <SyllabusPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );

describe("SyllabusPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dashboardApi.progress).mockResolvedValue({
      syllabusMatched: true,
      subjects: [subject("m", "Maths"), subject("p", "Physics")],
    });
    vi.mocked(syllabusApi.subject).mockImplementation(async (id) => ({
      _id: id,
      code: "X",
      name: id === "m" ? "Maths" : "Physics",
      units: [
        {
          _id: "u",
          number: 1,
          title: "Basics",
          topics: [
            { _id: "t1", title: "Limits" },
            { _id: "t2", title: "Series" },
          ],
        },
      ],
    }));
    vi.mocked(syllabusApi.status).mockResolvedValue({
      total: 2,
      done: 1,
      learning: 0,
      percent: 50,
      topics: { t1: "done" },
    });
    vi.mocked(syllabusApi.setStatus).mockResolvedValue({});
  });

  const press = async (topic: string, label: string) => {
    const group = await screen.findByRole("group", { name: `Progress for ${topic}` });
    const button = [...group.querySelectorAll("button")].find((b) => b.textContent === label)!;
    fireEvent.click(button);
    await waitFor(() => expect(syllabusApi.setStatus).toHaveBeenCalled());
    return vi.mocked(syllabusApi.setStatus).mock.calls[0]![0];
  };

  it("marks a topic as learning", async () => {
    show();
    expect(await press("Series", "Learning")).toEqual({ topicId: "t2", status: "learning" });
  });

  it("clears a mark when the selected button is pressed again", async () => {
    show();
    expect(await press("Limits", "Done")).toEqual({ topicId: "t1", status: "not_started" });
  });

  it("opens the subject named in the address", async () => {
    show("/student/syllabus?subject=p");
    expect(await screen.findByRole("heading", { name: "Physics" })).toBeInTheDocument();
    expect(syllabusApi.subject).toHaveBeenCalledWith("p");
  });

  it("asks for branch and semester when no syllabus matches", async () => {
    vi.mocked(dashboardApi.progress).mockResolvedValue({ syllabusMatched: false, subjects: [] });
    show();
    expect(await screen.findByRole("link", { name: "settings" })).toBeInTheDocument();
  });
});
