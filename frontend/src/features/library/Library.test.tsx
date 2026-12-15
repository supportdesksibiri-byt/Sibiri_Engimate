import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { toCsv, toMarkdown } from "@/features/tools/Extract";
import { libraryApi, type Standard } from "./api";
import LibraryPage from "./LibraryPage";

vi.mock("@/features/auth/AuthProvider", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("./api", async (original) => ({
  ...(await original<object>()),
  libraryApi: { branches: vi.fn(), list: vi.fn() },
}));
vi.mock("@/lib/api", () => ({ api: { request: vi.fn() } }));

const std: Standard = {
  id: "ISO 286",
  code: "ISO 286",
  title: "Limits and fits",
  covers: "Hole and shaft tolerances",
  body: "ISO",
  url: "https://www.iso.org",
};

const show = (kind: "standards" | "software" = "standards") =>
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LibraryPage kind={kind} />
    </QueryClientProvider>,
  );

describe("Library", () => {
  const lib = vi.mocked(libraryApi);
  const request = vi.mocked(api.request);

  beforeEach(() => {
    vi.clearAllMocks();
    lib.branches.mockResolvedValue({
      mine: "mechanical",
      branches: [
        { key: "mechanical", name: "Mechanical Engineering" },
        { key: "computer", name: "Computer Science" },
      ],
    });
    lib.list.mockResolvedValue([std]);
    request.mockResolvedValue([]);
  });

  it("opens on the student's own branch and shows the standards", async () => {
    show();
    expect(await screen.findByText("ISO 286")).toBeInTheDocument();
    await waitFor(() =>
      expect(lib.list).toHaveBeenCalledWith("standards", "mechanical", "", "", false),
    );
    expect(screen.getByRole("link", { name: "Publisher's site" })).toHaveAttribute(
      "href",
      "https://www.iso.org",
    );
  });

  it("changes the branch and searches", async () => {
    show();
    await screen.findByText("ISO 286");
    fireEvent.change(screen.getByLabelText("Branch"), { target: { value: "computer" } });
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "fits" } });
    await waitFor(() =>
      expect(lib.list).toHaveBeenLastCalledWith("standards", "computer", "fits", "", false),
    );
  });

  it("saves an item to the account with a stable key", async () => {
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Save ISO 286" }));
    await waitFor(() =>
      expect(request).toHaveBeenCalledWith("/me/items/saved", {
        method: "POST",
        json: {
          key: "standards:mechanical:ISO 286",
          data: { kind: "standards", branch: "mechanical", id: "ISO 286", title: "ISO 286" },
        },
      }),
    );
  });

  it("shows a message when the list cannot load", async () => {
    lib.list.mockRejectedValue(new Error("down"));
    show();
    expect(await screen.findByRole("alert")).toHaveTextContent(/could not load/);
  });
});

describe("Extract", () => {
  const rows = [{ name: 'Say "hi"', skills: ["a", "b"], note: "=SUM(A1)" }];
  it("makes safe CSV and Markdown", () => {
    const csv = toCsv(rows);
    expect(csv).toContain('"Say ""hi"""');
    expect(csv).toContain('"a; b"');
    expect(csv).toContain(`"'=SUM(A1)"`);
    expect(toMarkdown([{ a: "x|y" }])).toContain("x\\|y");
  });
});
