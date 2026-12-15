import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import "@/i18n";
import { api } from "@/lib/api";
import { ApiRequestError } from "@/lib/api-client";
import { ThemeProvider } from "@/lib/theme";
import ForgotPasswordPage from "./ForgotPasswordPage";

vi.mock("@/lib/api", () => ({
  api: { auth: { forgot: vi.fn(), verifyReset: vi.fn(), reset: vi.fn() } },
}));

const token = "short-lived-test-reset-token";
const email = "student@example.com";
const edit = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

function renderPage(admin = false, fromEmail = false) {
  const path = admin ? "/admin/forgot-password" : "/forgot-password";
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[fromEmail ? `${path}?step=code` : path]}>
        <ForgotPasswordPage admin={admin} />
      </MemoryRouter>
    </ThemeProvider>,
  );
}

async function verifyCode() {
  edit("Email", email);
  click("Send reset code");
  await screen.findByRole("heading", { name: "Enter your reset code" });
  edit("6-digit code", "123456");
  click("Verify code");
  await screen.findByRole("heading", { name: "Choose a new password" });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.auth.forgot).mockResolvedValue({ message: "Request accepted" });
  vi.mocked(api.auth.verifyReset).mockResolvedValue({ resetToken: token });
  vi.mocked(api.auth.reset).mockResolvedValue({ message: "Updated" });
});

describe("ForgotPasswordPage", () => {
  it("requests and verifies a code, confirms the password and returns to log in", async () => {
    renderPage(true);
    await verifyCode();
    expect(api.auth.forgot).toHaveBeenCalledWith({ email });
    expect(api.auth.verifyReset).toHaveBeenCalledWith({ email, code: "123456" });

    edit("New password", "NewPassword123");
    edit("Confirm password", "Different123");
    click("Save new password");
    expect(screen.getByText("Passwords do not match")).toBeInTheDocument();
    expect(api.auth.reset).not.toHaveBeenCalled();

    edit("Confirm password", "NewPassword123");
    click("Save new password");
    await screen.findByRole("heading", { name: "Password updated" });
    expect(api.auth.reset).toHaveBeenCalledWith({ resetToken: token, password: "NewPassword123" });
    expect(screen.getByRole("link", { name: "Back to log in" })).toHaveAttribute(
      "href",
      "/admin/login",
    );
  });

  it("returns to the email step when the reset grant expires", async () => {
    vi.mocked(api.auth.reset).mockRejectedValueOnce(
      new ApiRequestError(401, "UNAUTHORIZED", "Expired"),
    );
    renderPage();
    await verifyCode();
    edit("New password", "NewPassword123");
    edit("Confirm password", "NewPassword123");
    click("Save new password");
    expect(await screen.findByRole("alert")).toHaveTextContent("Your reset session expired.");
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue(email);
  });

  it("accepts the registered address and code when an admin opens the email in a new browser", async () => {
    renderPage(true, true);
    expect(screen.getByRole("heading", { name: "Enter your reset code" })).toBeInTheDocument();
    edit("Email", "admin@example.org");
    edit("6-digit code", "123456");
    click("Verify code");

    await screen.findByRole("heading", { name: "Choose a new password" });
    expect(api.auth.forgot).not.toHaveBeenCalled();
    expect(api.auth.verifyReset).toHaveBeenCalledWith({
      email: "admin@example.org",
      code: "123456",
    });
    expect(screen.getByRole("link", { name: "Back to log in" })).toHaveAttribute(
      "href",
      "/admin/login",
    );
  });

  it("validates the address and full pasted code, then clears the error on correction", async () => {
    renderPage(true, true);
    edit("Email", "invalid-address");
    edit("6-digit code", "0123457");
    click("Verify code");
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Invalid email address");
    expect(screen.getByLabelText("6-digit code")).toHaveAccessibleDescription(
      "Enter the 6-digit code",
    );
    expect(api.auth.verifyReset).not.toHaveBeenCalled();

    edit("Email", "ADMIN@Example.org");
    edit("6-digit code", " 012345 ");
    expect(screen.getByLabelText("6-digit code")).not.toHaveAttribute("aria-invalid");
    click("Verify code");
    await screen.findByRole("heading", { name: "Choose a new password" });
    expect(api.auth.verifyReset).toHaveBeenCalledWith({
      email: "admin@example.org",
      code: "012345",
    });
  });

  it("requires a valid password and explicit confirmation before saving", async () => {
    renderPage();
    await verifyCode();

    edit("New password", "short");
    click("Save new password");
    expect(screen.getByLabelText("New password")).toHaveAccessibleDescription(
      "Use at least 8 characters",
    );
    expect(screen.getByLabelText("Confirm password")).toHaveAccessibleDescription(
      "Enter your new password again",
    );

    const excessive = `A1${"é".repeat(36)}`;
    edit("New password", excessive);
    edit("Confirm password", excessive);
    click("Save new password");
    expect(screen.getByLabelText("New password")).toHaveAccessibleDescription(
      /maximum 72 UTF-8 bytes/,
    );
    expect(api.auth.reset).not.toHaveBeenCalled();

    const password = `A1${"é".repeat(35)}`;
    edit("New password", password);
    edit("Confirm password", password);
    click("Save new password");
    await screen.findByRole("heading", { name: "Password updated" });
    expect(api.auth.reset).toHaveBeenCalledWith({ resetToken: token, password });
  });

  it("returns to recovery if code verification cannot provide a usable reset grant", async () => {
    vi.mocked(api.auth.verifyReset).mockResolvedValueOnce({ resetToken: "invalid" });
    renderPage(true, true);
    edit("Email", "admin@example.org");
    edit("6-digit code", "123456");
    click("Verify code");

    expect(await screen.findByRole("alert")).toHaveTextContent("Your reset session expired.");
    expect(screen.getByRole("textbox", { name: "Email" })).toHaveValue("admin@example.org");
    expect(api.auth.reset).not.toHaveBeenCalled();
  });
});
