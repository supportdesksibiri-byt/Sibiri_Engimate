import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { moderationApi, type ReportedPost } from "./api";
import CommunityAdminPage from "./CommunityAdminPage";

vi.mock("./api", () => ({ moderationApi: { reports: vi.fn(), remove: vi.fn(), keep: vi.fn() } }));

const reported: ReportedPost = {
  kind: "answers",
  _id: "a1",
  title: "Why does my C program print garbage?",
  text: "A rude answer",
  reports: 2,
  createdAt: "2026-12-01T00:00:00Z",
  author: { name: "Someone", about: "Semester 3" },
};

describe("CommunityAdminPage", () => {
  it("removes a reported post after a yes", async () => {
    const api = vi.mocked(moderationApi);
    api.reports.mockResolvedValue([reported]);
    api.remove.mockResolvedValue({});
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CommunityAdminPage />
      </QueryClientProvider>,
    );
    expect(await screen.findByText("2 reports")).toBeInTheDocument();
    api.reports.mockResolvedValue([]);
    fireEvent.click(screen.getByRole("button", { name: "Remove post" }));
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith(reported));
    expect(await screen.findByText(/Nothing to check/)).toBeInTheDocument();
  });
});
