import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { api } from "@/lib/api";
import { ThemeProvider } from "@/lib/theme";
import RegisterPage from "./RegisterPage";

vi.mock("@/lib/api", () => ({
  api: {
    auth: {
      register: vi.fn(),
      googleStatus: vi.fn(),
      googleStart: vi.fn(),
      googleProfile: vi.fn(),
      googleRegister: vi.fn(),
    },
  },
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

const renderPage = (path = "/register") =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ThemeProvider>
        <MemoryRouter initialEntries={[path]}>
          <RegisterPage />
        </MemoryRouter>
      </ThemeProvider>
    </QueryClientProvider>,
  );

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

function chooseComputerScience() {
  type("Branch / Stream", "cse");
  fireEvent.click(screen.getByRole("option", { name: "Computer Science & Engineering" }));
}

async function fillValidForm(confirm = "Student1234") {
  type("Full name", "Test Student");
  type("Email", "t@college.in");
  chooseComputerScience();
  type("Semester", "1");
  type("Password", "Student1234");
  type("Confirm password", confirm);
  fireEvent.click(screen.getByRole("checkbox"));
  await screen.findByText("ticked");
}

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.mocked(api.auth.register).mockReset().mockResolvedValue({ email: "t@college.in" });
    vi.mocked(api.auth.googleStatus).mockReset().mockResolvedValue({ enabled: false });
    vi.mocked(api.auth.googleProfile).mockReset();
    vi.mocked(api.auth.googleRegister).mockReset();
  });

  it("offers Google below Create account and finishes the verified student's profile", async () => {
    vi.mocked(api.auth.googleStatus).mockResolvedValue({ enabled: true });
    const page = renderPage();
    const createAccount = screen.getByRole("button", { name: "Create account" });
    const continueWithGoogle = screen.getByRole("button", { name: "Continue with Google" });
    await waitFor(() => expect(continueWithGoogle).toBeEnabled());
    expect(continueWithGoogle).toHaveAccessibleDescription(/agree to the privacy policy/i);
    expect(
      createAccount.compareDocumentPosition(continueWithGoogle) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(continueWithGoogle.closest("form")).toBeNull();
    page.unmount();

    vi.mocked(api.auth.googleProfile).mockResolvedValue({
      email: "test@gmail.com",
      name: "Google Student",
    });
    renderPage("/register?via=google");
    const email = await screen.findByLabelText("Email");
    expect(email).toHaveValue("test@gmail.com");
    expect(email).toHaveAttribute("readonly");
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue with Google" })).not.toBeInTheDocument();
    chooseComputerScience();
    type("Semester", "1");
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    await waitFor(() =>
      expect(api.auth.googleRegister).toHaveBeenCalledWith({
        name: "Google Student",
        branch: "cse",
        semester: 1,
        role: "student",
        branchOther: "",
        semesterOther: "",
        consent: true,
      }),
    );
    expect(api.auth.register).not.toHaveBeenCalled();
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

  it("filters branch names and codes and supports keyboard selection", async () => {
    renderPage();
    await screen.findByText("ticked");
    const branch = screen.getByRole("combobox", { name: "Branch / Stream" });
    const search = (value: string) => fireEvent.change(branch, { target: { value } });
    fireEvent.focus(branch);
    expect(screen.getByRole("group", { name: "Computing" })).toBeInTheDocument();

    search("  CIVIL eng ");
    expect(screen.getByRole("option", { name: "Civil Engineering" })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: "Computer Science & Engineering" })).toBeNull();

    search("CSE");
    const option = screen.getByRole("option", { name: "Computer Science & Engineering" });
    fireEvent.keyDown(branch, { key: "ArrowDown" });
    expect(branch).toHaveAttribute("aria-activedescendant", option.id);
    fireEvent.keyDown(branch, { key: "Enter" });
    expect(branch).toHaveValue("Computer Science & Engineering");
    expect(branch).toHaveAttribute("aria-expanded", "false");

    search("civil");
    fireEvent.keyDown(branch, { key: "Escape" });
    expect(branch).toHaveValue("Computer Science & Engineering");
    expect(branch).toHaveAttribute("aria-expanded", "false");
    expect(api.auth.register).not.toHaveBeenCalled();
  });

  it("asks for typed details when the branch or semester is not listed", async () => {
    renderPage();
    await fillValidForm();
    type("Branch / Stream", "Unlisted branch");
    expect(screen.getByText("No matching branches")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("option", { name: "Other (not in this list)" }));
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
