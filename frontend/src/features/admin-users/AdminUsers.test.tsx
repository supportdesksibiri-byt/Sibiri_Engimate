import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { adminUsersApi, type AdminUser } from "./api";
import UsersAdminPage from "./UsersAdminPage";

vi.mock("./api", () => ({
  PAGE_SIZE: 20,
  adminUsersApi: {
    list: vi.fn(),
    exportCsv: vi.fn(),
    approve: vi.fn(),
    unsuspend: vi.fn(),
    archive: vi.fn(),
    restore: vi.fn(),
    stop: vi.fn(),
    addTeacher: vi.fn(),
  },
}));

const user = (patch: Partial<AdminUser>): AdminUser => ({
  _id: "u1",
  name: "Asha",
  email: "asha@t.local",
  role: "student",
  roleApproved: true,
  isVerified: true,
  branchId: { _id: "b1", name: "Computer Science & Engineering", code: "cse" },
  semester: 2,
  createdAt: "2026-12-01T00:00:00Z",
  lastLoginAt: "2026-12-12T10:00:00Z",
  ...patch,
});

const show = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <UsersAdminPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );

describe("UsersAdminPage", () => {
  const api = vi.mocked(adminUsersApi);

  beforeEach(() => vi.clearAllMocks());

  it("renders registered student details in a structured table", async () => {
    api.list.mockResolvedValue([user({})]);
    show();

    const table = await screen.findByRole("table");
    expect(table).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "User" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Role" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Academic / Dept" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Status" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Activity" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Actions" })).toBeInTheDocument();

    expect(screen.getByText("asha@t.local")).toBeInTheDocument();
    expect(screen.getByText("Computer Science & Engineering · Sem 2")).toBeInTheDocument();
  });

  it("approves a waiting teacher", async () => {
    api.list.mockResolvedValue([user({ role: "teacher", roleApproved: false })]);
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Approve Asha" }));
    await waitFor(() => expect(api.approve).toHaveBeenCalledWith("u1"));
  });

  it("needs a reason before suspending and supports unsuspending", async () => {
    api.list.mockResolvedValue([user({})]);
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Suspend Asha" }));
    fireEvent.click(screen.getByRole("button", { name: "Suspend account" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Give a reason.");
    expect(api.stop).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Reason to suspend Asha"), {
      target: { value: "Spam" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Suspend account" }));
    await waitFor(() => expect(api.stop).toHaveBeenCalledWith("u1", "suspend", "Spam"));
  });

  it("unsuspends a suspended user", async () => {
    api.list.mockResolvedValue([
      user({ blockedAt: "2026-12-02T00:00:00Z", blockedReason: "Policy" }),
    ]);
    api.unsuspend.mockResolvedValue({});
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Unsuspend Asha" }));
    await waitFor(() => expect(api.unsuspend).toHaveBeenCalledWith("u1"));
  });

  it("archives an active user after confirmation and restores archived users", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.list.mockResolvedValueOnce([user({})]);
    api.archive.mockResolvedValue({});
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Archive Asha" }));
    await waitFor(() => expect(api.archive).toHaveBeenCalledWith("u1"));

    api.list.mockResolvedValueOnce([user({ deletedAt: "2026-12-03T00:00:00Z" })]);
    api.restore.mockResolvedValue({});
    fireEvent.click(screen.getByRole("button", { name: "Archived" }));
    fireEvent.click(await screen.findByRole("button", { name: "Restore Asha" }));
    await waitFor(() => expect(api.restore).toHaveBeenCalledWith("u1"));
  });

  it("exports filtered users to CSV", async () => {
    api.list.mockResolvedValue([user({})]);
    api.exportCsv.mockResolvedValue(new Blob(["Name,Email\n"], { type: "text/csv" }));
    const createObjectURL = vi.fn(() => "blob:users");
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    show();
    await screen.findByRole("table");
    fireEvent.click(screen.getByRole("button", { name: "Export CSV" }));

    await waitFor(() => expect(api.exportCsv).toHaveBeenCalledWith("", "", undefined));
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:users");
    click.mockRestore();
  });

  it("offers no actions on an admin account", async () => {
    api.list.mockResolvedValue([user({ role: "platformAdmin" })]);
    show();
    await screen.findByText("asha@t.local");
    expect(screen.queryByRole("button", { name: "Suspend Asha" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Archive Asha" })).not.toBeInTheDocument();
    expect(screen.getByText("Protected")).toBeInTheDocument();
  });

  it("creates a teacher account", async () => {
    api.list.mockResolvedValue([]);
    api.addTeacher.mockResolvedValue({});
    show();
    fireEvent.click(screen.getByRole("button", { name: "Add teacher" }));
    const type = (label: string, value: string) =>
      fireEvent.change(screen.getByLabelText(label), { target: { value } });
    type("Teacher's name", "Anil Sen");
    type("Email", "anil@t.local");
    type("First password", "short");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(screen.getByText("Use at least 8 characters")).toBeInTheDocument();
    expect(api.addTeacher).not.toHaveBeenCalled();
    type("First password", "Teacher1234");
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByRole("status")).toHaveTextContent("anil@t.local");
    expect(api.addTeacher).toHaveBeenCalledWith({
      name: "Anil Sen",
      email: "anil@t.local",
      password: "Teacher1234",
    });
  });

  it("filters by status", async () => {
    api.list.mockResolvedValue([]);
    show();
    fireEvent.click(screen.getByRole("button", { name: "Waiting for approval" }));
    expect(await screen.findByText("Nobody is waiting for approval.")).toBeInTheDocument();
    expect(api.list).toHaveBeenLastCalledWith("", "pending", 1);
  });
});
