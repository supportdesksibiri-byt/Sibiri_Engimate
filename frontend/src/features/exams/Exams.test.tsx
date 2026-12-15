import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dashboardApi } from "@/features/dashboard/api";
import { syllabusApi } from "@/features/syllabus/api";
import { examsApi, PAGE_SIZE, type Question } from "./api";
import ExamsPage from "./ExamsPage";

vi.mock("./api", () => ({ PAGE_SIZE: 20, examsApi: { filters: vi.fn(), questions: vi.fn() } }));
vi.mock("@/features/dashboard/api", () => ({ dashboardApi: { progress: vi.fn() } }));
vi.mock("@/features/syllabus/api", () => ({ syllabusApi: { subject: vi.fn() } }));

const question = (n: number): Question => ({
  _id: String(n),
  text: `Question number ${n}`,
  marks: 5,
  year: 2023,
  session: "odd",
});

const show = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <ExamsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );

const lastSearch = () => vi.mocked(examsApi.questions).mock.lastCall;

describe("ExamsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(dashboardApi.progress).mockResolvedValue({
      syllabusMatched: true,
      subjects: [{ _id: "m", name: "Maths", total: 0, done: 0, percent: 0 }],
    });
    vi.mocked(syllabusApi.subject).mockResolvedValue({
      _id: "m",
      code: "M",
      name: "Maths",
      units: [],
    });
    vi.mocked(examsApi.filters).mockResolvedValue({ years: [2023, 2022], marks: [5] });
    vi.mocked(examsApi.questions).mockResolvedValue([question(1)]);
  });

  it("shows the questions and filters them by year", async () => {
    show();
    expect(await screen.findByText("Question number 1")).toBeInTheDocument();
    await screen.findByRole("option", { name: "2022" });
    fireEvent.change(screen.getByLabelText("Year"), { target: { value: "2022" } });
    await waitFor(() => expect(lastSearch()?.[1]).toMatchObject({ year: "2022" }));
  });

  it("searches only after two letters", async () => {
    show();
    const box = await screen.findByLabelText("Search in questions");
    fireEvent.change(box, { target: { value: "rolle" } });
    await waitFor(() => expect(lastSearch()?.[1]).toMatchObject({ q: "rolle" }));
  });

  it("loads the next page when the first one is full", async () => {
    vi.mocked(examsApi.questions).mockImplementation(async (_id, _search, page) =>
      page === 1 ? Array.from({ length: PAGE_SIZE }, (_, i) => question(i)) : [question(99)],
    );
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Show more" }));
    expect(await screen.findByText("Question number 99")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Show more" })).not.toBeInTheDocument();
  });

  it("says when there are no papers yet", async () => {
    vi.mocked(examsApi.questions).mockResolvedValue([]);
    show();
    expect(
      await screen.findByText("No question papers have been added for this subject yet."),
    ).toBeInTheDocument();
  });
});
