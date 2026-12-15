import { Button, Card, CardHeader, Input, Select, Textarea, Tips } from "@/components/ui";
import { Preview } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";
import { PREVIEWS, type PreviewId } from "./previews";

/** One layout for every screen that still waits for its backend. Nothing on it does anything yet. */
export default function PreviewPage({ id }: { id: PreviewId }) {
  const page = PREVIEWS[id];
  usePageMeta(`${page.title} - EngiMate`, page.about);

  return (
    <div className="mt-6 space-y-5">
      <Preview>this screen is not working yet. The items below are only examples.</Preview>
      <div className="rounded-[22px] bg-brand p-6 text-white">
        <h2 className="font-display text-xl font-bold">{page.title}</h2>
        <p className="mt-1 text-sm text-white/80">{page.about}</p>
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-[3fr_2fr]">
        <div className="min-w-0 space-y-5">
          {page.form && (
            <Card>
              <CardHeader icon={page.icon} tone="brand" title={page.form.title} />
              <fieldset disabled className="mt-4 space-y-3 opacity-70">
                {page.form.fields.map((field) =>
                  field.kind === "area" ? (
                    <Textarea key={field.label} label={field.label} rows={4} />
                  ) : field.kind === "choice" ? (
                    <Select key={field.label} label={field.label}>
                      {field.options?.map((o) => (
                        <option key={o}>{o}</option>
                      ))}
                    </Select>
                  ) : (
                    <Input key={field.label} label={field.label} type={field.kind} />
                  ),
                )}
                <Button>{page.form.button}</Button>
              </fieldset>
            </Card>
          )}
          <Card>
            <CardHeader icon={page.icon} tone="amber" title={page.listTitle} />
            <ul className="mt-4 space-y-2.5">
              {page.items.map(([name, note]) => (
                <li key={name} className="rounded-2xl border border-line p-3">
                  <p className="text-sm font-semibold break-words">{name}</p>
                  <p className="text-xs text-mute">{note}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <Card>
          <CardHeader icon="compass" title="How it will work" />
          <Tips tips={page.steps} />
        </Card>
      </div>
    </div>
  );
}
