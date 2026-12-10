import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { api } from "@/lib/api";
import { ThemeProvider } from "@/lib/theme";
import RegisterPage from "./RegisterPage";

vi.mock("@/lib/api", () => ({
  api: { auth: { register: vi.fn() } },
}));

// Stand-in for Google's widget: rendering it ticks the box straight away.
vi.mock("./recaptcha", () => ({
  SITE_KEY: "test",
  loadRecaptcha: () =>
    Promise.resolve({
      render: (el: HTMLElement, o: { callback: (token: string) => void }) => {
        el.textContent = "ticked";
        o.callback("google-token");
        return 0;
      },
    }),
}));

const renderPage = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <MemoryRouter>
          <RegisterPage />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

async function fillValidForm(confirm = "Student1234") {
  type("Full name", "Test Student");
  type("Email", "t@college.in");
  type("Branch / Stream", "cse");
  type("Semester", "1");
  type("Password", "Student1234");
  type("Confirm password", confirm);
  fireEvent.click(screen.getByRole("checkbox"));
  await screen.findByText("ticked");
}

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.mocked(api.auth.register).mockReset().mockResolvedValue({ email: "t@college.in" });
  });

  it("blocks submit when the passwords differ", async () => {
    renderPage();
    await fillValidForm("Student9999");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(api.auth.register).not.toHaveBeenCalled();
  });

  it("offers student sign-up with branch, semester and the captcha answer", async () => {
    renderPage();
    expect(screen.queryByRole("radio", { name: "Teacher" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
    await fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(api.auth.register).toHaveBeenCalled());
    expect(vi.mocked(api.auth.register).mock.calls[0]![0]).toMatchObject({
      role: "student",
      branch: "cse",
      semester: 1,
      captchaToken: "google-token",
      consent: true,
    });
  });

  it("asks for typed details when the branch or semester is not listed", async () => {
    renderPage();
    await fillValidForm();
    type("Branch / Stream", "other");
    type("Semester", "other");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByText("Type your branch or stream")).toBeInTheDocument();
    expect(screen.getByText("Type your semester details")).toBeInTheDocument();
    expect(api.auth.register).not.toHaveBeenCalled();

    type("Your branch / stream", "Robotics Engineering");
    type("Your semester details", "Passed out 2025");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() => expect(api.auth.register).toHaveBeenCalled());
    expect(vi.mocked(api.auth.register).mock.calls[0]![0]).toMatchObject({
      branch: "other",
      branchOther: "Robotics Engineering",
      semester: "other",
      semesterOther: "Passed out 2025",
    });
  });
});
