import { Button, Card, CardHeader, Textarea } from "@/components/ui";
import { download, useSaved } from "@/features/tools/kit";
import { MicButton } from "@/features/tools/MicButton";
import { usePageMeta } from "@/lib/usePageMeta";

/** Speak and get typed notes (F-37). The text stays in this browser. */
export default function VoiceNotesPage() {
  usePageMeta("Voice notes - EngiMate", "Speak your notes.");
  const [note, setNote] = useSaved("em_voice_note", "");

  return (
    <div className="mt-6 max-w-3xl">
      <Card className="space-y-4">
        <CardHeader icon="mic" tone="brand" title="Speak your notes" />
        <MicButton onText={(text) => setNote((now) => (now ? `${now} ${text}` : text))} />
        <Textarea
          label="Your notes"
          rows={12}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <div className="flex flex-wrap gap-2">
          <Button disabled={!note.trim()} onClick={() => download("notes.txt", note)}>
            Download
          </Button>
          <Button
            variant="outline"
            disabled={!note}
            onClick={() => window.confirm("Clear these notes?") && setNote("")}
          >
            Clear
          </Button>
        </div>
      </Card>
    </div>
  );
}
