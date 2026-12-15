import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { api } from "@/lib/api";
import { ThemeProvider } from "@/lib/theme";
import LoginPage from "./LoginPage";

const setUser = vi.fn();

vi.mock("./AuthProvider", () => ({
  useAuth: () => ({ user: null, loading: false, setUser }),
}));

vi.mock("@/lib/api", () => ({
  api: {
    auth: {
      login: vi.fn(),
      googleStatus: vi.fn(),
      googleStart: vi.fn(),
    },
  },
}));

vi.mock("./recaptcha", () => ({
  SITE_KEY: "test",
  loadRecaptcha: () =>
    Promise.resolve({
      render: (el: HTMLElement, o: { callback: (token: string) => void }) => {
        el.textContent = "ticked";
        o.callback("captcha-ok");
        return 0;
      },
    }),
}));

function renderLogin(initialPath = "/login", admin = false) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin/login" element={<LoginPage admin={admin} />} />
            <Route path="/student" element={<p>student portal</p>} />
            <Route path="/admin" element={<p>admin portal</p>} />
          </Routes>
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("LoginPage", () => {
  const loginMock = vi.mocked(api.auth.login);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(api.auth.googleStatus).mockResolvedValue({ enabled: true });
  });

  it("lets an admin log directly into the admin portal from the student login page", async () => {
    loginMock.mockResolvedValueOnce({
      accessToken: "token",
      user: {
        id: "a1",
        name: "EngiMate Admin",
        email: "admin@engimate.local",
        role: "platformAdmin",
        isVerified: true,
        language: "en",
        onboardingDone: false,
      },
    });

    renderLogin("/login");
    await screen.findByText("ticked");

    expect(screen.queryByRole("button", { name: "Admin portal" })).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "admin@engimate.local" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "Engi@Admin-nUJX576" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("admin portal")).toBeInTheDocument();
    expect(setUser).toHaveBeenCalledWith(expect.objectContaining({ role: "platformAdmin" }));
  });

  it("navigates students to the student portal", async () => {
    loginMock.mockResolvedValueOnce({
      accessToken: "token",
      user: {
        id: "s1",
        name: "Asha",
        email: "asha@example.com",
        role: "student",
        isVerified: true,
        language: "en",
        onboardingDone: true,
      },
    });

    renderLogin("/login");
    await screen.findByText("ticked");

    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "asha@example.com" } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Student123" } });
    fireEvent.click(screen.getByRole("button", { name: "Log in" }));

    expect(await screen.findByText("student portal")).toBeInTheDocument();
  });

  it("links to student login and admin recovery on /admin/login", async () => {
    renderLogin("/admin/login", true);
    await screen.findByText("ticked");
    expect(screen.getByRole("link", { name: "Student log in" })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
      "href",
      "/admin/forgot-password",
    );
  });

  it("shows Google availability and offers password recovery on /login", async () => {
    vi.mocked(api.auth.googleStatus).mockResolvedValueOnce({ enabled: false });
    renderLogin();

    const google = screen.getByRole("button", { name: "Continue with Google" });
    await screen.findByText("Google sign-in is currently unavailable.");
    await screen.findByText("ticked");
    expect(google).toBeDisabled();
    expect(screen.getByRole("link", { name: "Forgot password?" })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
  });

  it("starts Google sign-in from the public login page", async () => {
    vi.mocked(api.auth.googleStart).mockRejectedValueOnce(new Error("Could not start OAuth"));
    renderLogin();
    await screen.findByText("ticked");

    const google = screen.getByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect(google).toBeEnabled());
    fireEvent.click(google);

    expect(api.auth.googleStart).toHaveBeenCalledOnce();
    expect(await screen.findByRole("alert")).toHaveTextContent(/Google sign-in couldn.t finish/);
  });

  it("reminds visitors without an account to register first", async () => {
    renderLogin("/login");
    await screen.findByText("ticked");

    expect(
      screen.getByText(/Please register yourself first before logging in/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Register yourself" })).toHaveAttribute(
      "href",
      "/register",
    );
  });
});
