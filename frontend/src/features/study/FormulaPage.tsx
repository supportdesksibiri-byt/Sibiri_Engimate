import { useState } from "react";
import { Button, Card } from "@/components/ui";
import { Answer } from "@/features/ai/Answer";
import { Pills } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";
import { SHEETS } from "./formulas";

/** First-year formula sheets, printable or saved as PDF from the print box (F-16). */
export default function FormulaPage() {
  usePageMeta("Formula sheets - EngiMate", "First-year formulas on one page.");
  const [id, setId] = useState<(typeof SHEETS)[number]["id"]>("maths");
  const sheet = SHEETS.find((s) => s.id === id)!;
  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Pills label="Subject" options={SHEETS} value={id} onChange={setId} />
        <Button variant="outline" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
      </div>
      <Card>
        <h2 className="mb-3 font-display text-xl font-bold">{sheet.label}</h2>
        <Answer text={sheet.text} />
      </Card>
    </div>
  );
}
