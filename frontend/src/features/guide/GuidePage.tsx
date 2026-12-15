import { useQuery } from "@tanstack/react-query";
import { Link, useSearchParams } from "react-router-dom";
import { Button, Card, cn, IconTile } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { guideApi } from "./api";
import { Article } from "./Article";
import { Dictionary } from "./Dictionary";

function Reader({ slug }: { slug: string }) {
  const guide = useQuery({ queryKey: ["guide", slug], queryFn: () => guideApi.guide(slug) });
  if (guide.isError)
    return (
      <Card>
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load this guide.
        </p>
        <Button onClick={() => void guide.refetch()}>Try again</Button>
      </Card>
    );
  if (!guide.data) return <p className="text-mute">Loading the guide…</p>;
  return (
    <Card>
      <article>
        <h2 className="mb-3 font-display text-2xl font-bold">{guide.data.title}</h2>
        <Article text={guide.data.body} />
      </article>
    </Card>
  );
}

/** Help for new students: guides (F-09) and a dictionary of college words (F-10). */
export default function GuidePage() {
  usePageMeta("First-year guide - EngiMate", "Guides and college words for new students.");
  const [params] = useSearchParams();
  const guides = useQuery({ queryKey: ["guide", "list"], queryFn: guideApi.guides });
  const selected =
    guides.data?.find((g) => g.slug === params.get("guide"))?.slug ?? guides.data?.[0]?.slug;

  return (
    <div className="mt-6 grid grid-cols-1 items-start gap-5 xl:grid-cols-[3fr_2fr]">
      <div className="min-w-0 space-y-4">
        {guides.isError ? (
          <Card>
            <p role="alert" className="mb-3 font-medium text-warn">
              Could not load the guides.
            </p>
            <Button onClick={() => void guides.refetch()}>Try again</Button>
          </Card>
        ) : !guides.data ? (
          <p className="text-mute">Loading the guides…</p>
        ) : guides.data.length === 0 ? (
          <Card>
            <p className="text-sm text-mute">No guides have been added yet.</p>
          </Card>
        ) : (
          <nav aria-label="Guides" className="grid gap-2 sm:grid-cols-2">
            {guides.data.map((g) => (
              <Link
                key={g.slug}
                to={`?guide=${g.slug}`}
                aria-current={g.slug === selected ? "page" : undefined}
                className={cn(
                  "flex items-start gap-3 rounded-2xl border bg-card p-3.5 text-ink no-underline transition hover:-translate-y-0.5 hover:border-pri",
                  g.slug === selected ? "border-pri shadow-glow" : "border-line",
                )}
              >
                <IconTile name="compass" tone={g.slug === selected ? "brand" : "soft"} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold">{g.title}</span>
                  {g.summary && <span className="mt-1 block text-xs text-mute">{g.summary}</span>}
                </span>
              </Link>
            ))}
          </nav>
        )}
        {selected && <Reader slug={selected} />}
      </div>
      <Dictionary />
    </div>
  );
}
