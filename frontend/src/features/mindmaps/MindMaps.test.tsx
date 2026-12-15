import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mindMapsApi, type MindMap } from "./api";
import MindMapsPage from "./MindMapsPage";

vi.mock("./api", () => ({
  mindMapsApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), update: vi.fn(), remove: vi.fn() },
}));

const map: MindMap = {
  _id: "m1",
  title: "Thermodynamics",
  updatedAt: "2026-12-01T00:00:00Z",
  branches: [{ title: "First law", points: ["Energy is conserved"] }],
};

const show = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient()}>
        <MindMapsPage />
      </QueryClientProvider>
    </MemoryRouter>,
  );

describe("MindMapsPage", () => {
  const api = vi.mocked(mindMapsApi);

  beforeEach(() => {
    vi.clearAllMocks();
    api.list.mockResolvedValue([]);
    api.get.mockResolvedValue(map);
    api.create.mockResolvedValue(map);
    api.remove.mockResolvedValue({});
  });

  it("makes a mind map and shows it", async () => {
    show();
    await screen.findByText(/No mind maps yet/);
    api.list.mockResolvedValue([map]);
    fireEvent.change(screen.getByLabelText("Topic"), { target: { value: "Thermodynamics" } });
    fireEvent.click(screen.getByRole("button", { name: "Make mind map" }));
    expect(await screen.findByText("Energy is conserved")).toBeInTheDocument();
    expect(api.create.mock.calls[0]![0]).toBe("Thermodynamics");
  });

  it("shows why it could not make one", async () => {
    api.create.mockRejectedValue(new Error("Could not make the mind map. Try again."));
    show();
    fireEvent.change(screen.getByLabelText("Topic"), { target: { value: "Optics" } });
    fireEvent.click(screen.getByRole("button", { name: "Make mind map" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not make the mind map");
  });

  it("saves corrections and updates the selected map", async () => {
    api.list.mockResolvedValue([map]);
    api.update.mockResolvedValue({
      ...map,
      branches: [{ title: "First law", points: ["Corrected point"] }],
    });
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Edit mind map" }));
    fireEvent.change(screen.getByLabelText("Branch 1 points (one per line)"), {
      target: { value: "Corrected point" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save mind map" }));
    expect(await screen.findByText("Corrected point", { selector: "span" })).toBeInTheDocument();
    expect(api.update).toHaveBeenCalledWith("m1", {
      title: map.title,
      branches: [{ title: "First law", points: ["Corrected point"] }],
    });
  });

  it("deletes a saved map after a yes", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.list.mockResolvedValue([map]);
    show();
    fireEvent.click(await screen.findByRole("button", { name: "Delete mind map Thermodynamics" }));
    await waitFor(() => expect(api.remove).toHaveBeenCalled());
    expect(api.remove.mock.calls[0]![0]).toBe("m1");
  });
});
