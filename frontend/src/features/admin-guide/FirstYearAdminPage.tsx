import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, cn, Input, Textarea, PageHeader, CardHeader } from "@/components/ui";
import { api } from "@/lib/api";
import { usePageMeta } from "@/lib/usePageMeta";

const sections = {
  guides: { title: "Guides", item: "guide" },
  glossary: { title: "Glossary", item: "term" },
  checklist: { title: "Checklist", item: "checklist item" },
} as const;
type Section = keyof typeof sections;
type Entry = {
  _id: string;
  title?: string;
  slug?: string;
  summary?: string;
  body?: string;
  published?: boolean;
  order?: number;
  term?: string;
  meaning?: string;
  details?: string;
};

function contentBody(section: Section, fields: FormData) {
  const text = (key: string) => String(fields.get(key) ?? "").trim();
  if (section === "glossary") return { term: text("term"), meaning: text("meaning") };
  const base = { title: text("title"), order: Number(text("order")) };
  return section === "checklist"
    ? { ...base, details: text("details") }
    : {
        ...base,
        slug: text("slug"),
        summary: text("summary"),
        body: text("body"),
        published: fields.has("published"),
      };
}

function ContentEditor({ section }: { section: Section }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Entry | null>(null);
  const [formVersion, setFormVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const { item } = sections[section];
  const path = `/admin/${section}`;
  const entries = useQuery({
    queryKey: ["admin", "first-year", section],
    queryFn: () => api.request<Entry[]>(path),
  });
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["admin", "first-year", section] }),
      queryClient.invalidateQueries({
        queryKey: section === "checklist" ? ["checklist"] : ["guide"],
      }),
    ]);
  const save = useMutation({
    mutationFn: ({ entry, body }: { entry: Entry | null; body: ReturnType<typeof contentBody> }) =>
      api.request<Entry>(entry ? `${path}/${entry._id}` : path, {
        method: entry ? "PATCH" : "POST",
        json: body,
      }),
    onSuccess: async () => {
      setNotice(editing ? "Changes saved." : `Added ${item}.`);
      setEditing(null);
      setFormVersion((version) => version + 1);
      await refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (entry: Entry) => api.request(`${path}/${entry._id}`, { method: "DELETE" }),
    onSuccess: async (_, entry) => {
      if (editing?._id === entry._id) setEditing(null);
      setNotice(`Deleted ${item}.`);
      await refresh();
    },
  });
  const pending = save.isPending || remove.isPending;
  const error = save.error ?? remove.error;

  function select(entry: Entry | null) {
    save.reset();
    remove.reset();
    setNotice("");
    setEditing(entry);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setNotice("");
    remove.reset();
    save.mutate({ entry: editing, body: contentBody(section, new FormData(event.currentTarget)) });
  }

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader icon="book" title={sections[section].title} />
        {entries.isPending && (
          <p role="status" className="mt-3 text-sm text-mute">
            Loading content…
          </p>
        )}
        {entries.isError && (
          <div className="mt-3 space-y-3">
            <p role="alert" className="text-sm text-warn">
              Could not load the content.
            </p>
            <Button variant="outline" onClick={() => void entries.refetch()}>
              Try again
            </Button>
          </div>
        )}
        {entries.data?.length === 0 && <p className="mt-3 text-sm text-mute">No entries yet.</p>}
        <ul className="divide-y divide-line">
          {entries.data?.map((entry) => {
            const title = entry.title ?? entry.term;
            return (
              <li
                key={entry._id}
                className="flex flex-wrap items-start justify-between gap-2 py-3 text-sm"
              >
                <div className="min-w-0 flex-1 break-words">
                  <div className="font-semibold">{title}</div>
                  {section === "guides" && (
                    <p className="text-mute">{entry.published ? "Published" : "Draft"}</p>
                  )}
                </div>
                <button
                  type="button"
                  className="font-semibold text-pri disabled:opacity-50"
                  aria-label={`Edit ${title}`}
                  disabled={pending}
                  onClick={() => select(entry)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="font-semibold text-warn disabled:opacity-50"
                  aria-label={`Delete ${title}`}
                  disabled={pending}
                  onClick={() => {
                    const warning =
                      section === "checklist"
                        ? `Delete “${title}” and its student checkmarks?`
                        : `Delete “${title}”?`;
                    if (window.confirm(warning)) {
                      save.reset();
                      setNotice("");
                      remove.mutate(entry);
                    }
                  }}
                >
                  Delete
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <div className="mb-4">
          <CardHeader
            icon={editing ? "pen" : "plus"}
            tone="brand"
            title={editing ? `Edit ${item}` : `Add ${item}`}
          />
        </div>
        <form key={`${editing?._id ?? "new"}-${formVersion}`} onSubmit={submit}>
          <fieldset disabled={pending} className="space-y-4">
            {section === "glossary" ? (
              <>
                <Input
                  label="Term"
                  name="term"
                  required
                  maxLength={80}
                  defaultValue={editing?.term}
                />
                <Textarea
                  label="Meaning"
                  name="meaning"
                  required
                  maxLength={600}
                  defaultValue={editing?.meaning}
                  rows={4}
                />
              </>
            ) : (
              <>
                <Input
                  label="Title"
                  name="title"
                  required
                  maxLength={section === "guides" ? 120 : 160}
                  defaultValue={editing?.title}
                />
                {section === "guides" ? (
                  <>
                    <Input
                      label="Slug"
                      name="slug"
                      required
                      pattern="[a-z0-9]+(-[a-z0-9]+)*"
                      maxLength={80}
                      defaultValue={editing?.slug}
                      hint="Use lowercase letters, numbers and hyphens."
                    />
                    <Input
                      label="Summary"
                      name="summary"
                      maxLength={300}
                      defaultValue={editing?.summary}
                    />
                    <Textarea
                      label="Guide body (Markdown)"
                      name="body"
                      required
                      maxLength={20000}
                      defaultValue={editing?.body}
                      rows={8}
                    />
                    <label className="flex items-center gap-2 text-sm font-semibold">
                      <input
                        type="checkbox"
                        name="published"
                        defaultChecked={editing?.published}
                        className="accent-btn"
                      />{" "}
                      Publish for students
                    </label>
                  </>
                ) : (
                  <Textarea
                    label="Details"
                    name="details"
                    maxLength={600}
                    defaultValue={editing?.details}
                    rows={4}
                  />
                )}
                <Input
                  label="Display order"
                  name="order"
                  type="number"
                  min={0}
                  max={1000}
                  step={1}
                  defaultValue={editing?.order ?? 0}
                />
              </>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={save.isPending}>
                {editing ? "Save changes" : `Add ${item}`}
              </Button>
              {editing && (
                <Button variant="outline" onClick={() => select(null)}>
                  Cancel
                </Button>
              )}
            </div>
          </fieldset>
        </form>
        {error && (
          <p role="alert" className="mt-3 text-sm text-warn">
            {error.message}
          </p>
        )}
        {notice && (
          <p role="status" className="mt-3 text-sm text-ok">
            {notice}
          </p>
        )}
      </Card>
    </div>
  );
}

export default function FirstYearAdminPage() {
  usePageMeta(
    "First-year content - EngiMate",
    "Manage guides, glossary terms and checklist items.",
  );
  const [section, setSection] = useState<Section>("guides");
  return (
    <div className="space-y-5">
      <PageHeader
        icon="compass"
        title="First-year content"
        hint="Guides, glossary words and the checklist."
        back={{ to: "/admin", label: "← Admin home" }}
      />
      <div role="group" aria-label="First-year content type" className="flex flex-wrap gap-2">
        {(Object.keys(sections) as Section[]).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={section === key}
            className={cn(
              "rounded-full border px-4 py-2 text-sm font-semibold",
              section === key
                ? "border-transparent bg-brand text-white"
                : "border-line text-mute hover:bg-soft",
            )}
            onClick={() => setSection(key)}
          >
            {sections[key].title}
          </button>
        ))}
      </div>
      <ContentEditor key={section} section={section} />
    </div>
  );
}
