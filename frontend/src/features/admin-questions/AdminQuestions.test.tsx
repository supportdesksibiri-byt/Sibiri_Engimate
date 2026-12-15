import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { syllabusApi } from "@/features/syllabus/api";
import { adminQuestionsApi } from "./api";
import QuestionsAdminPage from "./QuestionsAdminPage";

vi.mock("./api", () => ({
  adminQuestionsApi: {
    subjects: vi.fn(),
    saved: vi.fn(),
    addPaper: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  },
}));
vi.mock("@/features/syllabus/api", () => ({ syllabusApi: { subject: vi.fn() } }));

const show = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <QuestionsAdminPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );

const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save questions" }));

describe("QuestionsAdminPage", () => {
  const api = vi.mocked(adminQuestionsApi);

  beforeEach(() => {
    vi.clearAllMocks();
    api.subjects.mockResolvedValue([{ _id: "m", code: "M1", name: "Maths", semester: 1 }]);
    api.saved.mockResolvedValue([]);
    api.addPaper.mockResolvedValue({ added: 1, skipped: 0 });
    vi.mocked(syllabusApi.subject).mockResolvedValue({
      _id: "m",
      code: "M1",
      name: "Maths",
      units: [],
    });
  });

  it("saves a typed question and empties the form", async () => {
    show();
    await screen.findByLabelText("Question 1 text");
    type("Year", "2023");
    type("Question 1 text", "State Rolle's theorem.");
    type("Question 1 marks", "5");
    save();
    expect(await screen.findByRole("status")).toHaveTextContent("Added 1 question.");
    expect(api.addPaper.mock.calls[0]![0]).toEqual({
      subjectId: "m",
      year: 2023,
      session: "odd",
      questions: [{ text: "State Rolle's theorem.", marks: 5 }],
    });
    expect(screen.getByLabelText("Question 1 text")).toHaveValue("");
  });

  it("asks for marks before saving", async () => {
    show();
    await screen.findByLabelText("Question 1 text");
    type("Question 1 text", "State Rolle's theorem.");
    save();
    expect(screen.getByRole("alert")).toHaveTextContent("Question 1: give the marks");
    expect(api.addPaper).not.toHaveBeenCalled();
  });

  it("deletes a saved question after a yes", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.saved.mockResolvedValue([
      { _id: "q1", text: "Wrong one", marks: 1, year: 2023, session: "odd" },
    ]);
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Delete saved question 1" }));
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith("q1"));
  });

  it("edits the saved question rather than adding another question", async () => {
    const question = { _id: "q1", text: "Old text", marks: 1, year: 2023, session: "odd" as const };
    api.saved.mockResolvedValue([question]);
    api.update.mockResolvedValue({ ...question, text: "State Bernoulli's theorem.", marks: 5 });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Edit saved question 1" }));
    type("Question text", "State Bernoulli's theorem.");
    type("Marks", "5");
    fireEvent.click(screen.getByRole("button", { name: "Save question" }));
    await waitFor(() =>
      expect(api.update).toHaveBeenCalledWith(
        "q1",
        expect.objectContaining({ text: "State Bernoulli's theorem.", marks: 5 }),
      ),
    );
    expect(api.addPaper).not.toHaveBeenCalled();
  });
});
