import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiRequestError } from "@/lib/api-client";
import { careerApi, type Plan } from "./api";
import CareerPage from "./CareerPage";

vi.mock("./api", () => ({ careerApi: { plan: vi.fn(), make: vi.fn() } }));
vi.mock("@/features/auth/AuthProvider", () => ({
  useAuth: () => ({ user: { semester: 3 } }),
}));

const plan: Plan = {
  branch: "Civil Engineering",
  goal: "Site engineer",
  years: [1, 2, 3, 4].map((year) => ({
    year,
    skills: [`Skill ${year}`],
    projects: [`Project ${year}`],
    prepare: [`Step ${year}`],
  })),
};

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <CareerPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );

describe("career roadmap", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the saved plan and marks the student's year", async () => {
    vi.mocked(careerApi.plan).mockResolvedValue(plan);
    show();
    expect(await screen.findByText("Skill 4")).toBeVisible();
    expect(screen.getByText("You are here").parentElement).toHaveTextContent("Year 2");
    expect(screen.getByLabelText("Your goal (optional)")).toHaveValue("Site engineer");
  });

  it("makes a plan", async () => {
    vi.mocked(careerApi.plan).mockResolvedValue(null);
    vi.mocked(careerApi.make).mockResolvedValue(plan);
    show();
    const button = await screen.findByRole("button", { name: "Make my plan" });
    fireEvent.change(screen.getByLabelText("Your goal (optional)"), {
      target: { value: " GATE " },
    });
    await vi.waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(await screen.findByText("Project 1")).toBeVisible();
    expect(vi.mocked(careerApi.make).mock.calls[0]![0]).toEqual({ goal: "GATE" });
  });

  it("sends the student to Settings when the branch is missing", async () => {
    vi.mocked(careerApi.plan).mockResolvedValue(null);
    vi.mocked(careerApi.make).mockRejectedValue(
      new ApiRequestError(400, "NO_BRANCH", "Add your branch in Settings first."),
    );
    show();
    const button = await screen.findByRole("button", { name: "Make my plan" });
    await vi.waitFor(() => expect(button).toBeEnabled());
    fireEvent.click(button);
    expect(await screen.findByRole("link", { name: "Open Settings" })).toHaveAttribute(
      "href",
      "/student/settings",
    );
  });
});
