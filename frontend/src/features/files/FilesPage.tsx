import { useRef, useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Icon } from "@/components/brand/Icon";
import { Button, buttonStyles, Card, CardHeader, cn, IconTile, Input } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { objectIdSchema, UPLOAD_POLICIES, uploadUrlSchema, type UploadPurpose } from "@/shared";
import { filesApi, type ScanStatus } from "./api";

const categories = {
  document: { label: "Document", formats: "PDF, DOCX, PPTX", icon: "book" },
  image: { label: "Image", formats: "JPEG, PNG, WebP", icon: "camera" },
  audio: { label: "Audio", formats: "MP3, MP4 audio, M4A, WAV, WebM audio", icon: "mic" },
} as const satisfies Record<UploadPurpose, unknown>;
const scanMessage = {
  pending: "Uploaded. Check for a download link after scanning.",
  clean: "Ready to open.",
  blocked: "This file was blocked during scanning.",
};
type Receipt = { id: string; name: string; scan?: ScanStatus };

export default function FilesPage() {
  usePageMeta("Files - EngiMate", "Upload files and retrieve them after scanning.");
  const [purpose, setPurpose] = useState<UploadPurpose>("document");
  const [file, setFile] = useState<File | null>(null);
  const [selection, setSelection] = useState(0);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [progress, setProgress] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [downloadId, setDownloadId] = useState("");
  const [idError, setIdError] = useState("");
  const retrieval = useRef<HTMLElement>(null);
  const getLink = useMutation({
    mutationFn: async (id: string) => {
      const result = await filesApi.download(id);
      return { ...result, expiresAt: Date.now() + result.expiresIn * 1000 };
    },
    onSuccess: (_result, id) =>
      setReceipt((current) => (current?.id === id ? { ...current, scan: "clean" } : current)),
  });
  const policy = UPLOAD_POLICIES[purpose];
  const busy = Boolean(progress);

  async function finish(uploaded: Receipt) {
    setProgress("Sending the file for scanning…");
    const { scanStatus } = await filesApi.complete(uploaded.id);
    setReceipt({ ...uploaded, scan: scanStatus });
    setFile(null);
    setSelection((value) => value + 1);
  }

  async function upload(selected: File) {
    const input = uploadUrlSchema.safeParse({
      purpose,
      mime: selected.type,
      size: selected.size,
      filename: selected.name,
    });
    if (!input.success)
      throw new Error(input.error.issues[0]?.message ?? "Choose an allowed file.");
    setProgress("Preparing the upload…");
    const ticket = await filesApi.prepare(input.data);
    setProgress("Uploading the file…");
    await filesApi.transfer(ticket.uploadUrl, selected);
    const uploaded = { id: ticket.fileId, name: selected.name };
    setReceipt(uploaded);
    await finish(uploaded);
  }

  async function runUpload(action: () => Promise<void>) {
    if (busy) return;
    setUploadError("");
    try {
      await action();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "Could not upload the file.");
    } finally {
      setProgress("");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (file) void runUpload(() => upload(file));
  }

  function check(id: string) {
    const input = objectIdSchema.safeParse(id.trim());
    if (!input.success) {
      setIdError("Enter a 24-character file ID.");
      return;
    }
    setIdError("");
    setDownloadId(input.data);
    getLink.mutate(input.data);
  }

  return (
    <section className="mt-6 space-y-4" aria-labelledby="files-title">
      <h2 id="files-title" className="sr-only">
        Files
      </h2>
      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader icon="plus" tone="brand" title="Upload a file" />
          <form onSubmit={submit} className="mt-4">
            <fieldset disabled={busy} className="space-y-4">
              <div role="group" aria-label="File type" className="grid grid-cols-3 gap-2">
                {(Object.keys(categories) as UploadPurpose[]).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={purpose === kind}
                    onClick={() => {
                      setPurpose(kind);
                      setFile(null);
                      setSelection((value) => value + 1);
                      setUploadError("");
                    }}
                    className={cn(
                      "flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border py-3 text-sm font-semibold transition-colors",
                      purpose === kind
                        ? "border-transparent bg-brand text-white shadow-glow"
                        : "border-line text-mute hover:border-pri hover:text-pri",
                    )}
                  >
                    <Icon name={categories[kind].icon} size={20} />
                    {categories[kind].label}
                  </button>
                ))}
              </div>
              <div>
                <input
                  key={selection}
                  id="file-choice"
                  type="file"
                  aria-label="Choose a file"
                  aria-describedby="file-hint"
                  accept={policy.mime.join(",")}
                  className="peer sr-only"
                  onChange={(event) => {
                    setFile(event.target.files?.[0] ?? null);
                    setUploadError("");
                  }}
                />
                <label
                  htmlFor="file-choice"
                  className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-bg2 px-4 py-7 text-center peer-focus-visible:border-pri peer-focus-visible:ring-2 peer-focus-visible:ring-pri/25 hover:border-pri"
                >
                  <IconTile name={categories[purpose].icon} size={52} />
                  <span className="max-w-full font-semibold break-all">
                    {file ? file.name : "Tap to choose a file"}
                  </span>
                  <span id="file-hint" className="text-xs text-mute">
                    {categories[purpose].formats}, up to {policy.maxBytes / (1024 * 1024)} MB.
                  </span>
                </label>
              </div>
              <Button type="submit" loading={busy} disabled={!file}>
                Upload file
              </Button>
            </fieldset>
          </form>
          {progress && (
            <p role="status" className="mt-3 text-sm text-mute">
              {progress}
            </p>
          )}
          {uploadError && (
            <p role="alert" className="mt-3 text-sm text-warn">
              {uploadError}
            </p>
          )}
          {receipt && (
            <div className="mt-4 space-y-2 rounded-2xl border border-line bg-bg2 p-4 text-sm">
              <p className="font-semibold break-words">{receipt.name}</p>
              <p className="text-mute">
                {receipt.scan
                  ? scanMessage[receipt.scan]
                  : "Stored. Finish the upload to request a scan."}
              </p>
              <p className="break-all text-mute">
                File ID <code className="font-semibold text-ink">{receipt.id}</code>
              </p>
              <p className="text-mute">Keep this ID to retrieve the file later.</p>
              {receipt.scan && receipt.scan !== "blocked" && (
                <Button
                  variant="outline"
                  disabled={getLink.isPending}
                  onClick={() => {
                    check(receipt.id);
                    retrieval.current?.scrollIntoView?.({ block: "nearest" });
                  }}
                >
                  Check for download
                </Button>
              )}
              {!receipt.scan && (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => void runUpload(() => finish(receipt))}
                >
                  Finish upload
                </Button>
              )}
            </div>
          )}
        </Card>

        <section ref={retrieval} aria-label="Retrieve a file">
          <Card>
            <CardHeader icon="search" title="Retrieve a file" />
            <form
              className="mt-4 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                check(downloadId);
              }}
            >
              <Input
                label="File ID"
                autoComplete="off"
                value={downloadId}
                error={idError}
                onChange={(event) => {
                  setDownloadId(event.target.value);
                  setIdError("");
                  getLink.reset();
                }}
              />
              <Button type="submit" variant="outline" loading={getLink.isPending}>
                Get download link
              </Button>
            </form>
            {getLink.isError && (
              <p role="alert" className="mt-3 text-sm text-warn">
                {getLink.error.message}
              </p>
            )}
            {getLink.data && (
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <a
                  href={getLink.data.url}
                  target="_blank"
                  rel="noreferrer"
                  className={buttonStyles()}
                  onClick={(event) => {
                    if (Date.now() >= getLink.data.expiresAt) {
                      event.preventDefault();
                      check(downloadId);
                    }
                  }}
                >
                  Open file
                </a>
                <span role="status" className="text-sm text-mute">
                  Link available for {Math.ceil(getLink.data.expiresIn / 60)} minutes.
                </span>
              </div>
            )}
          </Card>
        </section>
      </div>
    </section>
  );
}
