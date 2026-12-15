import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeProvider } from "@/lib/theme";
import AiChatPage from "@/portals/student/AiChatPage";
import { aiApi } from "./api";
import { mathDelimiters } from "./mathDelimiters";

vi.mock("./api", () => ({
  aiApi: { usage: vi.fn(), chats: vi.fn(), chat: vi.fn(), remove: vi.fn(), ask: vi.fn() },
}));
vi.mock("@/features/auth/AuthProvider", () => ({
  useAuth: () => ({ user: { name: "Priya", language: "en" }, logout: vi.fn() }),
}));

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <MemoryRouter>
          <AiChatPage />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );

const send = (text: string) => {
  fireEvent.change(screen.getByLabelText("Your question"), { target: { value: text } });
  fireEvent.click(screen.getByRole("button", { name: "Send question" }));
};

describe("AI chat", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Element.prototype.scrollIntoView = vi.fn();
    vi.mocked(aiApi.usage).mockResolvedValue({ limit: 50, remaining: 49 });
    vi.mocked(aiApi.chats).mockResolvedValue([]);
  });

  it("shows the answer and continues the same chat", async () => {
    vi.mocked(aiApi.ask).mockResolvedValue({
      conversationId: "c1",
      answer: "Force is **mass** times acceleration <img src=x>",
      remainingToday: 48,
    });
    renderPage();
    send("What is force?");
    expect((await screen.findByText("mass")).tagName).toBe("STRONG");
    expect(document.querySelector("main img")).toBeNull();

    send("Give an example");
    await waitFor(() => expect(aiApi.ask).toHaveBeenCalledTimes(2));
    expect(vi.mocked(aiApi.ask).mock.calls[1]![0]).toEqual({
      question: "Give an example",
      language: "en",
      conversationId: "c1",
    });
  });

  it("rewrites formulas but leaves code alone", () => {
    expect(mathDelimiters(String.raw`so \(V = IR\) holds`)).toBe("so $$V = IR$$ holds");
    expect(mathDelimiters(String.raw`\[ I = V/R \]`)).toBe("\n$$\nI = V/R\n$$\n");
    const code = "`" + String.raw`\(x\)` + "`";
    expect(mathDelimiters(code)).toBe(code);
  });

  it("reads single-dollar formulas but not prices", () => {
    expect(mathDelimiters(String.raw`Current $ I = \frac{V}{R} $ A`)).toBe(
      String.raw`Current $$I = \frac{V}{R}$$ A`,
    );
    expect(mathDelimiters("It costs $5, not $10.")).toBe("It costs $5, not $10.");
    const block = "$$x^2$$ and $$y^2$$";
    expect(mathDelimiters(block)).toBe(block);
  });

  it("draws a formula", async () => {
    vi.mocked(aiApi.ask).mockResolvedValue({
      conversationId: "c1",
      answer: String.raw`\[ I = \frac{V}{R} \]`,
      remainingToday: 49,
    });
    renderPage();
    send("Ohm's law?");
    await waitFor(() => expect(document.querySelector(".katex .mfrac")).not.toBeNull());
  });

  it("shows the answer while it is still being written", async () => {
    let finish!: () => void;
    vi.mocked(aiApi.ask).mockImplementation((_input, onToken) => {
      onToken("Force is a ");
      onToken("push");
      return new Promise((resolve) => {
        finish = () =>
          resolve({ conversationId: "c1", answer: "Force is a push or pull", remainingToday: 48 });
      });
    });
    renderPage();
    send("What is force?");
    expect(await screen.findByText("Force is a push")).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("Still writing");
    finish();
    expect(await screen.findByText("Force is a push or pull")).toBeVisible();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("keeps the question when the AI is unavailable", async () => {
    vi.mocked(aiApi.ask).mockRejectedValue(new Error("The AI is not available right now."));
    renderPage();
    send("What is force?");
    expect(await screen.findByRole("alert")).toHaveTextContent("not available");
    expect(screen.getByLabelText("Your question")).toHaveValue("What is force?");
  });
});
