import { Button, Card, Input, Textarea } from "@/components/ui";
import { useSaved } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";

type Slide = { title: string; points: string };
const START: Slide[] = [
  { title: "Title of my talk", points: "My name\nMy college" },
  { title: "Problem", points: "" },
  { title: "Solution", points: "" },
  { title: "Thank you", points: "Questions?" },
];

/** Plan slides and print them (F-50). The draft stays in this browser. */
export default function SlidesPage() {
  usePageMeta("Slide builder - EngiMate", "Plan your presentation.");
  const [slides, setSlides] = useSaved<Slide[]>("em_slides", START);
  const set = (i: number, change: Partial<Slide>) =>
    setSlides(slides.map((s, j) => (j === i ? { ...s, ...change } : s)));

  return (
    <div className="mt-6 space-y-5">
      <div className="flex flex-wrap gap-2 print:hidden">
        <Button onClick={() => setSlides([...slides, { title: "New slide", points: "" }])}>
          Add slide
        </Button>
        <Button variant="outline" onClick={() => window.print()}>
          Print or save as PDF
        </Button>
      </div>
      <ol className="space-y-5">
        {slides.map((slide, i) => (
          <li key={i} className="grid items-center gap-4 lg:grid-cols-2">
            <Card className="space-y-3 print:hidden">
              <Input
                label={`Slide ${i + 1} title`}
                value={slide.title}
                onChange={(e) => set(i, { title: e.target.value })}
              />
              <Textarea
                label={`Slide ${i + 1} points, one per line`}
                rows={3}
                value={slide.points}
                onChange={(e) => set(i, { points: e.target.value })}
              />
              <Button
                variant="ghost"
                disabled={slides.length === 1}
                onClick={() => setSlides(slides.filter((_, j) => j !== i))}
              >
                Remove slide {i + 1}
              </Button>
            </Card>
            <div className="flex aspect-video w-full min-w-0 flex-col justify-center overflow-hidden rounded-[22px] bg-brand p-6 text-white">
              <h3 className="font-display text-2xl font-bold break-words">{slide.title}</h3>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                {slide.points
                  .split("\n")
                  .filter((p) => p.trim())
                  .map((p, j) => (
                    <li key={j} className="break-words">
                      {p}
                    </li>
                  ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
