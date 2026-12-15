import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import FirstYearAdminPage from "./FirstYearAdminPage";

vi.mock("@/lib/api", () => ({ api: { request: vi.fn() } }));

it("publishes a guide, then loads the separate glossary and checklist endpoints", async () => {
  const request = vi.mocked(api.request);
  request.mockResolvedValue([]);
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <FirstYearAdminPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );
  await screen.findByText("No entries yet.");
  fireEvent.change(screen.getByLabelText("Title"), { target: { value: "Choosing a branch" } });
  fireEvent.change(screen.getByLabelText("Slug"), { target: { value: "choosing-a-branch" } });
  fireEvent.change(screen.getByLabelText("Guide body (Markdown)"), {
    target: { value: "## Start here" },
  });
  fireEvent.click(screen.getByRole("checkbox", { name: "Publish for students" }));
  fireEvent.click(screen.getByRole("button", { name: "Add guide" }));
  expect(await screen.findByText("Added guide.")).toBeInTheDocument();
  expect(request).toHaveBeenCalledWith("/admin/guides", {
    method: "POST",
    json: {
      title: "Choosing a branch",
      slug: "choosing-a-branch",
      summary: "",
      body: "## Start here",
      order: 0,
      published: true,
    },
  });
  fireEvent.click(screen.getByRole("button", { name: "Glossary" }));
  await waitFor(() => expect(request).toHaveBeenCalledWith("/admin/glossary"));
  fireEvent.click(screen.getByRole("button", { name: "Checklist" }));
  await waitFor(() => expect(request).toHaveBeenCalledWith("/admin/checklist"));
});
