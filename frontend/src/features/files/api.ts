import { api } from "@/lib/api";
import type { UploadUrlInput } from "@/shared";

export type ScanStatus = "pending" | "clean" | "blocked";

export const filesApi = {
  prepare: (info: UploadUrlInput) =>
    api.request<{ fileId: string; uploadUrl: string }>("/files/upload-url", {
      method: "POST",
      json: info,
    }),
  transfer: async (url: string, file: File) => {
    // The storage URL already carries its own authorization.
    const response = await fetch(url, {
      method: "PUT",
      body: file,
      headers: { "Content-Type": file.type },
      credentials: "omit",
    });
    if (!response.ok) throw new Error("Storage could not accept the file. Try uploading it again.");
  },
  complete: (id: string) =>
    api.request<{ fileId: string; scanStatus: ScanStatus }>(`/files/${id}/complete`, {
      method: "POST",
    }),
  download: (id: string) =>
    api.request<{ url: string; expiresIn: number }>(`/files/${id}/download-url`),
};
