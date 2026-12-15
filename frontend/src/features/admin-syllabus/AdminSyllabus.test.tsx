import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { syllabusApi } from "@/features/syllabus/api";
import { adminSyllabusApi } from "./api";
import SyllabusAdminPage from "./SyllabusAdminPage";

vi.mock("./api", () => ({
  adminSyllabusApi: {
    universities: vi.fn(),
    branches: vi.fn(),
    regulations: vi.fn(),
    subjects: vi.fn(),
    addRegulation: vi.fn(),
    addSubject: vi.fn(),
    addUnit: vi.fn(),
    addTopic: vi.fn(),
    rename: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));
vi.mock("@/features/syllabus/api", () => ({ syllabusApi: { subject: vi.fn() } }));

const show = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <SyllabusAdminPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("SyllabusAdminPage", () => {
  const api = vi.mocked(adminSyllabusApi);

  beforeEach(() => {
    vi.clearAllMocks();
    api.universities.mockResolvedValue([{ _id: "uni", name: "MAKAUT" }]);
    api.branches.mockResolvedValue([
      { _id: "cse", name: "CSE" },
      { _id: "ee", name: "EE" },
    ]);
    api.regulations.mockResolvedValue([{ _id: "reg", name: "2024" }]);
    api.subjects.mockResolvedValue([{ _id: "m", name: "Maths", code: "M1", branchIds: ["cse"] }]);
    api.addSubject.mockResolvedValue({ _id: "p", name: "Physics", code: "P1", branchIds: [] });
    api.addTopic.mockResolvedValue({});
    vi.mocked(syllabusApi.subject).mockResolvedValue({
      _id: "m",
      code: "M1",
      name: "Maths",
      units: [{ _id: "u1", number: 1, title: "Calculus", topics: [] }],
    });
  });

  it("adds a common subject to every branch", async () => {
    show();
    await screen.findByRole("button", { name: "Add subject" });
    type("Subject name", "Physics");
    type("Subject code", "P1");
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Add subject" }));
    await waitFor(() => expect(api.addSubject).toHaveBeenCalled());
    expect(api.addSubject.mock.calls[0]![0]).toMatchObject({
      regulationId: "reg",
      semester: 1,
      name: "Physics",
      branchIds: ["cse", "ee"],
    });
  });

  it("adds one topic for each line", async () => {
    show();
    await screen.findByLabelText("New topics for unit 1");
    type("New topics for unit 1", "Limits\n\n  Series  ");
    fireEvent.click(screen.getByRole("button", { name: "Add topics" }));
    await waitFor(() => expect(api.addTopic).toHaveBeenCalledTimes(2));
    expect(api.addTopic.mock.calls).toEqual([
      ["u1", "Limits", 0],
      ["u1", "Series", 1],
    ]);
  });

  it("saves a regulation's effective date through the regulation endpoint", async () => {
    api.update.mockResolvedValue({});
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Edit regulation date" }));
    type("Effective from", "2026-08-10");
    fireEvent.click(screen.getByRole("button", { name: "Save details" }));
    await waitFor(() =>
      expect(api.update).toHaveBeenCalledWith("regulations", "reg", {
        effectiveFrom: "2026-08-10",
      }),
    );
  });

  it("does not delete without a yes", async () => {
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Delete subject Maths" }));
    expect(confirm).toHaveBeenCalled();
    expect(api.remove).not.toHaveBeenCalled();
  });
});
