import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { AccountForm } from "./AccountForm";
import { PasswordForm } from "./PasswordForm";

const setUser = vi.fn();
vi.mock("@/lib/api", () => ({ api: { updateProfile: vi.fn(), changePassword: vi.fn() } }));
vi.mock("@/features/auth/AuthProvider", () => ({
  useAuth: () => ({ user: { name: "Priya", email: "p@x.in", language: "en" }, setUser }),
}));

const show = (page: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient()}>{page}</QueryClientProvider>);
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const press = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

describe("settings", () => {
  beforeEach(() => vi.clearAllMocks());

  it("saves the name and language", async () => {
    vi.mocked(api.updateProfile).mockResolvedValue({ name: "Priya Sen" } as never);
    show(<AccountForm />);
    type("Full name", "Priya Sen");
    type("Language for AI answers", "bn");
    press("Save details");
    expect(await screen.findByRole("status")).toHaveTextContent("saved");
    expect(vi.mocked(api.updateProfile).mock.calls[0]![0]).toEqual({
      name: "Priya Sen",
      language: "bn",
    });
    expect(setUser).toHaveBeenCalled();
  });

  it("does not send an empty name", () => {
    show(<AccountForm />);
    type("Full name", " ");
    press("Save details");
    expect(screen.getByRole("alert")).toHaveTextContent("full name");
    expect(api.updateProfile).not.toHaveBeenCalled();
  });

  it("checks that the new passwords match", () => {
    show(<PasswordForm />);
    type("Current password", "OldPass123");
    type("New password", "NewPass123");
    type("New password again", "NewPass124");
    press("Change password");
    expect(screen.getByRole("alert")).toHaveTextContent("do not match");
    expect(api.changePassword).not.toHaveBeenCalled();
  });

  it("changes the password and empties the boxes", async () => {
    vi.mocked(api.changePassword).mockResolvedValue({} as never);
    show(<PasswordForm />);
    type("Current password", "OldPass123");
    type("New password", "NewPass123");
    type("New password again", "NewPass123");
    press("Change password");
    expect(await screen.findByRole("status")).toHaveTextContent("changed");
    expect(vi.mocked(api.changePassword).mock.calls[0]![0]).toEqual({
      currentPassword: "OldPass123",
      password: "NewPass123",
    });
    await waitFor(() => expect(screen.getByLabelText("Current password")).toHaveValue(""));
  });
});
