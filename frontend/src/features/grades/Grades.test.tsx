import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { gradesApi } from "./api";
import GradesPage from "./GradesPage";

vi.mock("./api", () => ({
  gradesApi: {
    scale: vi.fn(),
    results: vi.fn(),
    calculate: vi.fn(),
    save: vi.fn(),
    remove: vi.fn(),
  },
}));
vi.mock("@/features/auth/AuthProvider", () => ({ useAuth: () => ({ user: { semester: 2 } }) }));

const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <GradesPage />
    </QueryClientProvider>,
  );

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe("GradesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(gradesApi.scale).mockResolvedValue({ O: 10, E: 9, A: 8, F: 2 });
    vi.mocked(gradesApi.results).mockResolvedValue({
      cgpa: 9,
      credits: 4,
      semesters: [
        { semester: 1, sgpa: 9, credits: 4, entries: [{ name: "Maths", credits: 4, grade: "E" }] },
      ],
    });
    vi.mocked(gradesApi.save).mockResolvedValue({
      semester: 2,
      sgpa: 9.2,
      credits: 5,
      entries: [],
    });
  });

  it("shows the SGPA while typing and saves only the filled lines", async () => {
    show();
    await screen.findByLabelText("Subject 1 name");
    type("Subject 1 name", "Physics");
    type("Subject 1 credits", "3");
    type("Subject 1 grade", "O");
    type("Subject 2 name", "Lab");
    type("Subject 2 credits", "2");
    type("Subject 2 grade", "A");
    expect(screen.getByText("9.20")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save semester 2" }));
    await waitFor(() => expect(gradesApi.save).toHaveBeenCalled());
    expect(vi.mocked(gradesApi.save).mock.calls[0]![0]).toEqual({
      semester: 2,
      entries: [
        { name: "Physics", credits: 3, grade: "O" },
        { name: "Lab", credits: 2, grade: "A" },
      ],
    });
  });

  it("does not save a half-filled line", async () => {
    show();
    await screen.findByLabelText("Subject 1 name");
    type("Subject 1 name", "Physics");
    fireEvent.click(screen.getByRole("button", { name: "Save semester 2" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Each subject needs");
    expect(gradesApi.save).not.toHaveBeenCalled();
  });

  it("checks the result through the API without saving a semester", async () => {
    const entries = [{ name: "Physics", credits: 3, grade: "O" }];
    vi.mocked(gradesApi.calculate).mockResolvedValue({ entries, credits: 3, sgpa: 10 });
    show();
    await screen.findByLabelText("Subject 1 name");
    type("Subject 1 name", "Physics");
    type("Subject 1 credits", "3");
    type("Subject 1 grade", "O");
    fireEvent.click(screen.getByRole("button", { name: "Check SGPA" }));
    expect(await screen.findByText("SGPA checked without saving.")).toBeInTheDocument();
    expect(gradesApi.calculate).toHaveBeenCalledWith(entries);
    expect(gradesApi.save).not.toHaveBeenCalled();
  });

  it("opens a saved semester for editing", async () => {
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Edit semester 1" }));
    expect(screen.getByLabelText("Subject 1 name")).toHaveValue("Maths");
  });
});
