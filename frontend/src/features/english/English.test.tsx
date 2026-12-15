import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { englishApi, type Attempt } from "./api";
import EnglishPage from "./EnglishPage";

vi.mock("@/features/guide/api", () => ({
  guideApi: { glossary: () => Promise.resolve([{ term: "Torque", meaning: "A turning force." }]) },
}));

vi.mock("./api", () => ({
  englishApi: { prompts: vi.fn(), list: vi.fn(), get: vi.fn(), check: vi.fn(), remove: vi.fn() },
}));

const attempt: Attempt = {
  _id: "a1",
  task: "Introduce yourself.",
  answer: "I am study engineering.",
  corrected: "I am studying engineering.",
  score: 6,
  mistakes: [{ wrong: "am study", right: "am studying", why: "Use -ing after am." }],
  tips: ["Add your name."],
  createdAt: "2026-12-01T00:00:00Z",
};

const show = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <EnglishPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );

const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Your answer"), { target: { value } });
const button = () => screen.getByRole("button", { name: "Check my English" });

describe("EnglishPage", () => {
  const api = vi.mocked(englishApi);

  beforeEach(() => {
    vi.clearAllMocks();
    api.prompts.mockResolvedValue([{ id: "intro", level: "easy", task: "Introduce yourself." }]);
    api.list.mockResolvedValue([]);
    api.get.mockResolvedValue(attempt);
    api.check.mockResolvedValue(attempt);
    api.remove.mockResolvedValue({});
  });

  it("sends the answer and shows the feedback", async () => {
    show();
    await screen.findByLabelText("Your answer");
    api.list.mockResolvedValue([attempt]);
    type("I am study engineering.");
    fireEvent.click(button());
    expect(await screen.findByText("I am studying engineering.")).toBeInTheDocument();
    expect(screen.getByText("Use -ing after am.")).toBeInTheDocument();
    expect(api.check.mock.calls[0]![0]).toEqual({
      promptId: "intro",
      answer: "I am study engineering.",
    });
  });

  it("shows a word of the day from the glossary", async () => {
    show();
    expect(await screen.findByText("Torque")).toBeInTheDocument();
  });

  it("waits for a full sentence", async () => {
    show();
    await screen.findByLabelText("Your answer");
    type("Hi");
    expect(button()).toBeDisabled();
  });

  it("shows the average and deletes after a yes", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.list.mockResolvedValue([attempt, { ...attempt, _id: "a2", score: 9 }]);
    show();
    expect(await screen.findByText("7.5")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Delete answer 1" }));
    await waitFor(() => expect(api.remove).toHaveBeenCalled());
    expect(api.remove.mock.calls[0]![0]).toBe("a1");
  });
});
