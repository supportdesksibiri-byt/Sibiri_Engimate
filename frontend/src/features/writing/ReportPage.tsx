import { Button, Card, CardHeader, Input, Textarea } from "@/components/ui";
import { download, useSaved } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";

const SECTIONS = ["Abstract", "Introduction", "Method", "Results", "Conclusion", "References"];

/** Build a report section by section (F-49). The draft stays in this browser. */
export default function ReportPage() {
  usePageMeta("Report builder - EngiMate", "Write a report section by section.");
  const [draft, setDraft] = useSaved<Record<string, string>>("em_report", {});
  const set = (key: string, value: string) => setDraft({ ...draft, [key]: value });
  const title = draft.title?.trim() || "My report";
  const filled = SECTIONS.filter((s) => draft[s]?.trim());

  return (
    <div className="mt-6 grid items-start gap-5 xl:grid-cols-2">
      <Card className="space-y-4 print:hidden">
        <CardHeader icon="pen" tone="brand" title="Your report" />
        <Input
          label="Title"
          value={draft.title ?? ""}
          onChange={(e) => set("title", e.target.value)}
        />
        {SECTIONS.map((s) => (
          <Textarea
            key={s}
            label={s}
            rows={3}
            value={draft[s] ?? ""}
            onChange={(e) => set(s, e.target.value)}
          />
        ))}
      </Card>
      <div className="space-y-3 xl:sticky xl:top-4">
        <div className="flex flex-wrap gap-2 print:hidden">
          <Button onClick={() => window.print()}>Print or save as PDF</Button>
          <Button
            variant="outline"
            onClick={() =>
              download(
                "report.md",
                [`# ${title}`, ...filled.map((s) => `## ${s}\n\n${draft[s]}`)].join("\n\n"),
              )
            }
          >
            Download text
          </Button>
        </div>
        <Card aria-label="Report preview" className="space-y-4">
          <h2 className="text-center font-display text-2xl font-bold break-words">{title}</h2>
          {filled.length === 0 && <p className="text-center text-sm text-mute">Start typing.</p>}
          {filled.map((s) => (
            <section key={s}>
              <h3 className="font-display font-semibold">{s}</h3>
              <p className="mt-1 text-sm break-words whitespace-pre-wrap">{draft[s]}</p>
            </section>
          ))}
        </Card>
      </div>
    </div>
  );
}
