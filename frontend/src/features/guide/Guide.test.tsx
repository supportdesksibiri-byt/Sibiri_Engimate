import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { guideApi } from "./api";
import GuidePage from "./GuidePage";

vi.mock("./api", () => ({ guideApi: { guides: vi.fn(), guide: vi.fn(), glossary: vi.fn() } }));

const show = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <GuidePage />
      </QueryClientProvider>
    </MemoryRouter>,
  );

describe("GuidePage", () => {
  const api = vi.mocked(guideApi);

  beforeEach(() => {
    vi.clearAllMocks();
    api.guides.mockResolvedValue([
      { slug: "grades", title: "Grades" },
      { slug: "attendance", title: "Attendance" },
    ]);
    api.guide.mockImplementation(async (slug) => ({
      slug,
      title: slug === "grades" ? "Grades" : "Attendance",
      body: slug === "grades" ? "| Grade | O |\n|---|---|\n| Points | 10 |" : "Attend classes.",
    }));
    api.glossary.mockResolvedValue([
      { _id: "1", term: "Backlog", meaning: "A subject you still have to pass." },
      { _id: "2", term: "CGPA", meaning: "Your average over all semesters." },
    ]);
  });

  it("shows the first guide with its table, and opens another", async () => {
    show();
    expect(await screen.findByRole("table")).toHaveTextContent("Points10");
    fireEvent.click(screen.getByRole("link", { name: "Attendance" }));
    expect(await screen.findByText("Attend classes.")).toBeInTheDocument();
  });

  it("searches the dictionary", async () => {
    show();
    await screen.findByText("CGPA");
    fireEvent.change(screen.getByLabelText("Search a word"), { target: { value: "back" } });
    expect(screen.getByText("Backlog")).toBeInTheDocument();
    expect(screen.queryByText("CGPA")).not.toBeInTheDocument();
  });
});
