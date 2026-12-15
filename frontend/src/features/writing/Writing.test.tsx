import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { writingApi } from "./api";
import WritingPage from "./WritingPage";

vi.mock("./api", () => ({ writingApi: { check: vi.fn() } }));

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <WritingPage />
    </QueryClientProvider>,
  );

const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Your writing"), { target: { value } });
const button = () => screen.getByRole("button", { name: "Check my writing" });
const text = "The experiment were performed in the laboratory.";

describe("WritingPage", () => {
  const check = vi.mocked(writingApi.check);

  beforeEach(() => vi.clearAllMocks());

  it("sends the text with its kind and shows the fixes", async () => {
    check.mockResolvedValue({
      summary: "Clear, but check your verbs.",
      fixes: [{ wrong: "experiment were", right: "experiment was", why: "It is one experiment." }],
      suggestions: ["Add your readings."],
    });
    show();
    fireEvent.click(screen.getByRole("button", { name: "Report" }));
    type(text);
    fireEvent.click(button());
    expect(await screen.findByText("experiment was")).toBeInTheDocument();
    expect(screen.getByText("Add your readings.")).toBeInTheDocument();
    expect(check.mock.calls[0]![0]).toEqual({ kind: "report", text });
  });

  it("waits for a few sentences", () => {
    show();
    type("Too short");
    expect(button()).toBeDisabled();
  });

  it("shows why it could not check", async () => {
    check.mockRejectedValue(new Error("Could not check your writing. Try again."));
    show();
    type(text);
    fireEvent.click(button());
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not check your writing");
  });
});
