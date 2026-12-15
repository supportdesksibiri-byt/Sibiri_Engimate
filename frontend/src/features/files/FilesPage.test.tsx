import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import FilesPage from "./FilesPage";
import { filesApi } from "./api";

vi.mock("./api", () => ({
  filesApi: { prepare: vi.fn(), transfer: vi.fn(), complete: vi.fn(), download: vi.fn() },
}));

const id = "507f1f77bcf86cd799439011";
const uploadUrl = "https://storage.example.com/upload";
const downloadUrl = "https://storage.example.com/download";
const show = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FilesPage />
    </QueryClientProvider>,
  );

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(filesApi.prepare).mockResolvedValue({ fileId: id, uploadUrl });
  vi.mocked(filesApi.transfer).mockResolvedValue(undefined);
  vi.mocked(filesApi.complete).mockResolvedValue({ fileId: id, scanStatus: "pending" });
  vi.mocked(filesApi.download).mockResolvedValue({ url: downloadUrl, expiresIn: 600 });
});

it("uploads to storage, retries scan submission against the same file and fetches a download link", async () => {
  vi.mocked(filesApi.complete).mockRejectedValueOnce(new Error("Scanner queue unavailable"));
  show();
  const file = new File(["test PDF"], "notes.pdf", { type: "application/pdf" });
  fireEvent.change(screen.getByLabelText("Choose a file"), { target: { files: [file] } });
  fireEvent.click(screen.getByRole("button", { name: "Upload file" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Scanner queue unavailable");
  expect(filesApi.prepare).toHaveBeenCalledWith({
    purpose: "document",
    filename: "notes.pdf",
    size: file.size,
    mime: "application/pdf",
  });
  expect(filesApi.transfer).toHaveBeenCalledWith(uploadUrl, file);

  fireEvent.click(screen.getByRole("button", { name: "Finish upload" }));
  fireEvent.click(await screen.findByRole("button", { name: "Check for download" }));
  expect(await screen.findByRole("link", { name: "Open file" })).toHaveAttribute(
    "href",
    downloadUrl,
  );
  expect(filesApi.complete).toHaveBeenNthCalledWith(1, id);
  expect(filesApi.complete).toHaveBeenNthCalledWith(2, id);
  expect(filesApi.transfer).toHaveBeenCalledTimes(1);
  expect(filesApi.download).toHaveBeenCalledWith(id);
});
