import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { labsApi } from "./api";
import LabsPage from "./LabsPage";

vi.mock("./api", () => ({ labsApi: { viva: vi.fn() } }));

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LabsPage />
    </QueryClientProvider>,
  );
const type = (value: string) =>
  fireEvent.change(screen.getByLabelText("Experiment name"), { target: { value } });
const press = () => fireEvent.click(screen.getByRole("button", { name: "Get questions" }));

describe("lab viva practice", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows questions with the answers hidden", async () => {
    vi.mocked(labsApi.viva).mockResolvedValue({
      questions: [{ question: "What is Ohm's law?", answer: "V = I x R" }],
    });
    show();
    type("  Ohm's law  ");
    press();
    expect(await screen.findByText(/What is Ohm's law\?/)).toBeVisible();
    expect(screen.getByText("V = I x R")).not.toBeVisible();
    expect(vi.mocked(labsApi.viva).mock.calls[0]![0]).toEqual({ experiment: "Ohm's law" });
  });

  it("needs a name before asking", () => {
    show();
    type("ab");
    expect(screen.getByRole("button", { name: "Get questions" })).toBeDisabled();
  });

  it("shows why it failed and keeps the name", async () => {
    vi.mocked(labsApi.viva).mockRejectedValue(new Error("Could not make the questions."));
    show();
    type("Simple pendulum");
    press();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not");
    expect(screen.getByLabelText("Experiment name")).toHaveValue("Simple pendulum");
  });
});
