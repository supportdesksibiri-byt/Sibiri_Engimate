import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button, Card, CardHeader, Input } from "@/components/ui";
import { guideApi } from "./api";

/** College words explained simply (F-10). */
export function Dictionary() {
  const [text, setText] = useState("");
  const glossary = useQuery({ queryKey: ["guide", "glossary"], queryFn: guideApi.glossary });
  // The whole list is short, so it is filtered here as you type.
  const wanted = text.trim().toLowerCase();
  const terms = glossary.data?.filter(
    (t) => t.term.toLowerCase().includes(wanted) || t.meaning.toLowerCase().includes(wanted),
  );

  return (
    <Card>
      <div className="mb-4">
        <CardHeader icon="book" tone="amber" title="College dictionary" />
      </div>
      <Input
        label="Search a word"
        type="search"
        placeholder="e.g. backlog"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      {glossary.isError ? (
        <div className="mt-3">
          <p role="alert" className="mb-2 text-sm font-medium text-warn">
            Could not load the dictionary.
          </p>
          <Button variant="outline" onClick={() => void glossary.refetch()}>
            Try again
          </Button>
        </div>
      ) : !terms ? (
        <p className="mt-3 text-sm text-mute">Loading…</p>
      ) : terms.length === 0 ? (
        <p className="mt-3 text-sm text-mute">
          {wanted ? "No word matches. Try asking the AI doubt solver." : "No words added yet."}
        </p>
      ) : (
        <dl className="mt-3 space-y-2">
          {terms.map((t) => (
            <div key={t._id} className="flex gap-3 rounded-2xl border border-line p-3">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-[30%] bg-soft font-display font-bold text-pri"
              >
                {t.term.charAt(0).toUpperCase()}
              </span>
              <div className="min-w-0">
                <dt className="font-semibold break-words text-pri">{t.term}</dt>
                <dd className="mt-0.5 text-sm break-words">{t.meaning}</dd>
              </div>
            </div>
          ))}
        </dl>
      )}
    </Card>
  );
}
