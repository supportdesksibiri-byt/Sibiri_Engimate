import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import SetupPage from "./SetupPage";

const setUser = vi.fn();
const navigate = vi.fn();

vi.mock("react-router-dom", async (original) => ({
  ...(await original<Record<string, unknown>>()),
  useNavigate: () => navigate,
}));

vi.mock("@/features/auth/AuthProvider", () => ({
  useAuth: () => ({
    user: {
      id: "s1",
      name: "Google Student",
      email: "student@gmail.com",
      role: "student",
      isVerified: true,
      language: "en",
      onboardingDone: false,
    },
    setUser,
  }),
}));

vi.mock("@/lib/api", () => ({
  api: {
    academics: {
      universities: vi.fn(),
      branches: vi.fn(),
    },
    updateOnboarding: vi.fn(),
  },
}));

describe("SetupPage (post-Google full student configuration)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.academics.universities).mockResolvedValue([
      { _id: "507f1f77bcf86cd799439011", name: "MAKAUT" },
    ]);
    vi.mocked(api.academics.branches).mockResolvedValue([
      { _id: "507f1f77bcf86cd799439012", name: "Computer Science & Engineering" },
    ]);
  });

  it("configures university, branch, semester, personal info, skills, and links", async () => {
    vi.mocked(api.updateOnboarding).mockResolvedValue({
      id: "s1",
      name: "Google Student",
      email: "student@gmail.com",
      role: "student",
      isVerified: true,
      language: "bn",
      onboardingDone: true,
    });

    render(
      <MemoryRouter>
        <QueryClientProvider client={new QueryClient()}>
          <SetupPage />
        </QueryClientProvider>
      </MemoryRouter>,
    );

    await screen.findByRole("option", { name: "MAKAUT" });
    fireEvent.change(screen.getByLabelText("University"), {
      target: { value: "507f1f77bcf86cd799439011" },
    });
    fireEvent.change(screen.getByLabelText("Branch / Stream"), {
      target: { value: "507f1f77bcf86cd799439012" },
    });
    fireEvent.change(screen.getByLabelText("Semester"), { target: { value: "2" } });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    fireEvent.change(screen.getByLabelText("Preferred language"), { target: { value: "bn" } });
    fireEvent.change(screen.getByLabelText("Phone number (optional)"), {
      target: { value: "+91 98765 43210" },
    });
    fireEvent.change(screen.getByLabelText("About you / career goal (optional)"), {
      target: { value: "Aspiring embedded developer" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    fireEvent.change(screen.getByLabelText("Skills (comma-separated, optional)"), {
      target: { value: "C, Python" },
    });
    fireEvent.change(screen.getByLabelText("GitHub URL (optional)"), {
      target: { value: "https://github.com/student" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save full profile" }));

    await waitFor(() =>
      expect(api.updateOnboarding).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Google Student",
          universityId: "507f1f77bcf86cd799439011",
          branchId: "507f1f77bcf86cd799439012",
          semester: 2,
          language: "bn",
          phone: "+91 98765 43210",
          about: "Aspiring embedded developer",
          skills: ["C", "Python"],
          links: { github: "https://github.com/student" },
        }),
      ),
    );
    expect(setUser).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith("/student");
  });
});
