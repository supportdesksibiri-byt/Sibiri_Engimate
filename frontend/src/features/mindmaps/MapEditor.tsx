import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Input, Textarea } from "@/components/ui";
import { mindMapsApi, type MindMap } from "./api";

type Draft = { id: number; title: string; points: string };

export function MapEditor({ map, onClose }: { map: MindMap; onClose: () => void }) {
  const nextId = useRef(map.branches.length);
  const [title, setTitle] = useState(map.title);
  const [branches, setBranches] = useState<Draft[]>(() =>
    map.branches.map((branch, id) => ({
      id,
      title: branch.title,
      points: branch.points.join("\n"),
    })),
  );
  const [problem, setProblem] = useState("");
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: (changes: Pick<MindMap, "title" | "branches">) =>
      mindMapsApi.update(map._id, changes),
    onSuccess: (updated) => {
      queryClient.setQueryData(["mindmaps", updated._id], updated);
      void queryClient.invalidateQueries({ queryKey: ["mindmaps"], exact: true });
      onClose();
    },
  });

  function edit(id: number, patch: Partial<Omit<Draft, "id">>) {
    setBranches((all) =>
      all.map((branch) => (branch.id === id ? { ...branch, ...patch } : branch)),
    );
    setProblem("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = title.trim();
    const items = branches.map((branch) => ({
      title: branch.title.trim(),
      points: branch.points
        .split(/\r?\n/)
        .map((point) => point.trim())
        .filter(Boolean),
    }));
    if (
      !name ||
      items.length === 0 ||
      items.some(
        (branch) =>
          !branch.title ||
          branch.points.length > 10 ||
          branch.points.some((point) => point.length > 160),
      )
    ) {
      setProblem(
        "Enter a map title and a title for each branch. Each branch can have up to 10 points of 160 characters each.",
      );
      return;
    }
    setProblem("");
    save.mutate({ title: name, branches: items });
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={save.isPending} className="space-y-4">
        <Input
          label="Mind map title"
          value={title}
          required
          maxLength={120}
          onChange={(event) => {
            setTitle(event.target.value);
            setProblem("");
          }}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {branches.map((branch, index) => (
            <div key={branch.id} className="space-y-3 rounded-2xl border border-line p-4">
              <Input
                label={`Branch ${index + 1} title`}
                value={branch.title}
                required
                maxLength={100}
                onChange={(event) => edit(branch.id, { title: event.target.value })}
              />
              <Textarea
                label={`Branch ${index + 1} points (one per line)`}
                value={branch.points}
                rows={4}
                onChange={(event) => edit(branch.id, { points: event.target.value })}
              />
              <Button
                variant="ghost"
                disabled={branches.length === 1}
                aria-label={`Remove branch ${index + 1}`}
                onClick={() => {
                  setBranches((all) => all.filter((entry) => entry.id !== branch.id));
                  setProblem("");
                }}
              >
                Remove branch
              </Button>
            </div>
          ))}
        </div>
        <Button
          variant="outline"
          disabled={branches.length >= 12}
          onClick={() => {
            const branch = { id: nextId.current++, title: "", points: "" };
            setBranches((all) => [...all, branch]);
          }}
        >
          Add branch
        </Button>
        {(problem || save.isError) && (
          <p role="alert" className="text-sm text-warn">
            {problem || save.error?.message}
          </p>
        )}
        <div className="flex gap-2">
          <Button type="submit" loading={save.isPending}>
            Save mind map
          </Button>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
