import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { communityApi, type Answer, type Question } from "./api";
import CommunityPage from "./CommunityPage";
import { when } from "./when";

vi.mock("./api", async (original) => ({
  ...(await original<object>()),
  communityApi: {
    list: vi.fn(),
    ask: vi.fn(),
    answers: vi.fn(),
    answer: vi.fn(),
    accept: vi.fn(),
    vote: vi.fn(),
    report: vi.fn(),
    remove: vi.fn(),
  },
}));

const post = {
  createdAt: "2026-12-01T00:00:00Z",
  author: { name: "Rohit M", about: "Semester 5" },
  votes: 3,
  voted: false,
  reported: false,
  mine: false,
};
const question: Question = {
  ...post,
  _id: "q1",
  title: "Why does my C program print garbage?",
  details: "",
  topic: "Programming",
  answerCount: 1,
};
const answer: Answer = { ...post, _id: "a1", text: "Check the loop.", accepted: false };

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CommunityPage />
    </QueryClientProvider>,
  );
const press = async (name: string | RegExp) =>
  fireEvent.click(await screen.findByRole("button", { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("CommunityPage", () => {
  const api = vi.mocked(communityApi);

  beforeEach(() => {
    vi.clearAllMocks();
    api.list.mockResolvedValue({ items: [question], hasMore: false });
    api.answers.mockResolvedValue([answer]);
  });

  it("asks a question", async () => {
    api.ask.mockResolvedValue({});
    show();
    await press("Ask a question");
    type("Question", "How do I solve a matrix rank problem?");
    type("Topic", "Mathematics");
    await press("Post question");
    await waitFor(() =>
      expect(api.ask.mock.calls[0]![0]).toEqual({
        title: "How do I solve a matrix rank problem?",
        details: "",
        topic: "Mathematics",
      }),
    );
  });

  it("opens the answers, adds one, votes and reports", async () => {
    api.answer.mockResolvedValue({});
    api.vote.mockResolvedValue({});
    api.report.mockResolvedValue({});
    show();
    await press("1 answer");
    expect(await screen.findByText("Check the loop.")).toBeInTheDocument();
    type("Your answer", "Use i < n.");
    await press("Post answer");
    await press(/Vote for Why does my C program.*3 votes/);
    await press("Report answer by Rohit M");
    await waitFor(() => {
      expect(api.answer).toHaveBeenCalledWith("q1", "Use i < n.");
      expect(api.vote).toHaveBeenCalledWith("questions", "q1", true);
      expect(api.report).toHaveBeenCalledWith("answers", "a1");
    });
  });

  it("lets the asker mark an answer and delete the question, but not vote for it", async () => {
    api.list.mockResolvedValue({ items: [{ ...question, mine: true }], hasMore: false });
    api.accept.mockResolvedValue({});
    api.remove.mockResolvedValue({});
    vi.spyOn(window, "confirm").mockReturnValue(true);
    show();
    expect(await screen.findByRole("button", { name: /Vote for Why does/ })).toBeDisabled();
    await press("1 answer");
    await press("Mark as helpful");
    await press(`Delete ${question.title}`);
    await waitFor(() => {
      expect(api.accept).toHaveBeenCalledWith("q1", "a1");
      expect(api.remove).toHaveBeenCalledWith("questions", "q1");
    });
  });

  it("asks the server for the chosen view and topic", async () => {
    show();
    await press("Unanswered");
    await press("Physics");
    await waitFor(() => expect(api.list).toHaveBeenLastCalledWith("open", "Physics", "", 1));
  });

  it("writes times in words", () => {
    const now = Date.parse("2026-12-01T12:00:00Z");
    expect(when("2026-12-01T11:59:50Z", now)).toBe("just now");
    expect(when("2026-12-01T10:00:00Z", now)).toBe("2 hours ago");
    expect(when("2026-11-30T12:00:00Z", now)).toBe("yesterday");
  });
});
