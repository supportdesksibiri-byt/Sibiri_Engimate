import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { Button, Card, CardHeader, cn, IconTile, Input } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { mindMapsApi } from "./api";
import { MapView } from "./MapView";
import { MapEditor } from "./MapEditor";

function Selected({ id }: { id: string }) {
  const [editing, setEditing] = useState(false);
  const map = useQuery({ queryKey: ["mindmaps", id], queryFn: () => mindMapsApi.get(id) });
  if (map.isError)
    return (
      <Card>
        <p role="alert" className="mb-3 font-medium text-warn">
          Could not load this mind map.
        </p>
        <Button onClick={() => void map.refetch()}>Try again</Button>
      </Card>
    );
  if (!map.data) return <p className="text-mute">Loading the mind map…</p>;
  return (
    <Card>
      {editing ? (
        <MapEditor map={map.data} onClose={() => setEditing(false)} />
      ) : (
        <>
          <div className="mb-4 flex justify-end">
            <Button variant="outline" onClick={() => setEditing(true)}>
              Edit mind map
            </Button>
          </div>
          <MapView map={map.data} />
          <p className="mt-4 text-xs text-mute">
            Made by AI. It can be wrong, so check it with your notes.
          </p>
        </>
      )}
    </Card>
  );
}

const EXAMPLES = ["Laws of thermodynamics", "Types of bridges", "Operating system basics"];

/** AI mind maps (F-36). */
export default function MindMapsPage() {
  usePageMeta("Mind maps - EngiMate", "Turn a topic into a study mind map.");
  const [params, setParams] = useSearchParams();
  const [topic, setTopic] = useState("");
  const queryClient = useQueryClient();
  const maps = useQuery({ queryKey: ["mindmaps"], queryFn: mindMapsApi.list });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["mindmaps"], exact: true });

  const create = useMutation({
    mutationFn: mindMapsApi.create,
    onSuccess: async (map) => {
      queryClient.setQueryData(["mindmaps", map._id], map);
      await refresh();
      setTopic("");
      setParams({ map: map._id });
    },
    // The day's AI count changes either way (a failed try is given back).
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["ai", "usage"] }),
  });
  const remove = useMutation({
    mutationFn: mindMapsApi.remove,
    onSuccess: async () => {
      setParams({});
      await refresh();
    },
  });

  const selected = maps.data?.find((m) => m._id === params.get("map"))?._id ?? maps.data?.[0]?._id;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (topic.trim().length >= 2 && !create.isPending) create.mutate(topic.trim());
  };

  return (
    <div className="mt-6 space-y-5">
      <Card>
        <CardHeader icon="nodes" tone="brand" title="Make a mind map" />
        <form onSubmit={submit} className="mt-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <Input
              label="Topic"
              placeholder="e.g. Laws of thermodynamics"
              maxLength={200}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>
          <Button type="submit" disabled={topic.trim().length < 2} loading={create.isPending}>
            Make mind map
          </Button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((name) => (
            <button
              key={name}
              type="button"
              onClick={() => setTopic(name)}
              className="cursor-pointer rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-mute transition-colors hover:border-pri hover:text-pri"
            >
              {name}
            </button>
          ))}
        </div>
        {create.isPending && (
          <p role="status" className="mt-3 text-sm text-mute">
            The AI is drawing your mind map. This can take a few minutes.
          </p>
        )}
        {create.isError && (
          <p role="alert" className="mt-3 text-sm font-medium text-warn">
            {create.error.message}
          </p>
        )}
      </Card>

      {maps.isError ? (
        <Card>
          <p role="alert" className="mb-3 font-medium text-warn">
            Could not load your mind maps.
          </p>
          <Button onClick={() => void maps.refetch()}>Try again</Button>
        </Card>
      ) : !maps.data ? (
        <p className="text-mute">Loading your mind maps…</p>
      ) : maps.data.length === 0 ? (
        <Card className="flex flex-col items-center gap-3 border-dashed py-10 text-center">
          <IconTile name="nodes" size={56} />
          <p className="text-sm text-mute">
            No mind maps yet. Type a topic above to make your first one.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[260px_1fr]">
          <nav aria-label="Saved mind maps">
            <ul className="space-y-2">
              {maps.data.map((m) => (
                <li
                  key={m._id}
                  className={cn(
                    "flex items-center gap-2 rounded-2xl border bg-card py-1 pr-3 pl-2.5 transition-colors hover:border-pri",
                    m._id === selected ? "border-pri shadow-glow" : "border-line",
                  )}
                >
                  <IconTile name="nodes" size={34} tone={m._id === selected ? "brand" : "soft"} />
                  <button
                    type="button"
                    aria-current={m._id === selected || undefined}
                    onClick={() => setParams({ map: m._id })}
                    className="min-w-0 flex-1 cursor-pointer py-2.5 text-left text-sm font-semibold break-words"
                  >
                    {m.title}
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete mind map ${m.title}`}
                    disabled={remove.isPending}
                    onClick={() => {
                      if (window.confirm(`Delete the mind map "${m.title}"?`)) remove.mutate(m._id);
                    }}
                    className="cursor-pointer text-xs font-semibold text-warn disabled:opacity-60"
                  >
                    Delete
                  </button>
                </li>
              ))}
            </ul>
            {remove.isError && (
              <p role="alert" className="mt-2 text-sm font-medium text-warn">
                Could not delete. {remove.error.message}
              </p>
            )}
          </nav>
          {selected && <Selected key={selected} id={selected} />}
        </div>
      )}
    </div>
  );
}
