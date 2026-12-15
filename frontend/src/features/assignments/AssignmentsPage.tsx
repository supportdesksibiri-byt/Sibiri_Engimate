import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, CardHeader, cn, Input, Textarea } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import { tasksApi, type Task, type TaskFilter, type TaskInput } from "./api";
import { DateBadge, type BadgeTone } from "./DateBadge";
import { dueLabel } from "./dueLabel";

const EMPTY = { title: "", subject: "", due: "", notes: "" };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });

function localDeadline(iso: string) {
  const date = new Date(iso);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function TaskForm({ task, onFinish }: { task: Task | null; onFinish: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() =>
    task
      ? {
          title: task.title,
          subject: task.subject ?? "",
          notes: task.notes ?? "",
          due: localDeadline(task.dueAt),
        }
      : EMPTY,
  );
  const [problem, setProblem] = useState("");
  const save = useMutation({
    mutationFn: (input: TaskInput) =>
      task ? tasksApi.update(task._id, input) : tasksApi.add(input),
    onSuccess: () => {
      setForm(EMPTY);
      onFinish();
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: ["tasks"] }),
        queryClient.invalidateQueries({ queryKey: ["notifications"] }),
      ]);
    },
  });
  const set = (key: keyof typeof EMPTY, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setProblem("");
    save.reset();
  };

  function submit(e: FormEvent) {
    e.preventDefault();
    const title = form.title.trim();
    const deadline = new Date(form.due);
    if (!title || !form.due || Number.isNaN(deadline.getTime()))
      return setProblem("Enter a title and a deadline.");
    save.mutate({
      title,
      ...(task || form.subject.trim() ? { subject: form.subject.trim() } : {}),
      ...(task || form.notes.trim() ? { notes: form.notes.trim() } : {}),
      // the box holds local time; the API wants it with a timezone
      dueAt: task && form.due === localDeadline(task.dueAt) ? task.dueAt : deadline.toISOString(),
    });
  }

  const error = problem || (save.isError ? `Could not save. ${save.error.message}` : "");

  return (
    <Card>
      <CardHeader
        icon={task ? "pen" : "plus"}
        tone="brand"
        title={task ? "Edit assignment" : "New assignment"}
      />
      <form onSubmit={submit} noValidate className="mt-4 space-y-3">
        <fieldset disabled={save.isPending} className="space-y-3">
          <Input
            label="Title"
            maxLength={160}
            placeholder="e.g. Physics lab report"
            value={form.title}
            onChange={(e) => set("title", e.target.value)}
          />
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <Input
              label="Subject (optional)"
              maxLength={80}
              value={form.subject}
              onChange={(e) => set("subject", e.target.value)}
            />
            <Input
              label="Deadline"
              type="datetime-local"
              value={form.due}
              onChange={(e) => set("due", e.target.value)}
            />
          </div>
          <Textarea
            label="Notes (optional)"
            rows={3}
            maxLength={2000}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
          {error && (
            <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={save.isPending}>
              {task ? "Save changes" : "Add assignment"}
            </Button>
            {task && (
              <Button variant="outline" onClick={onFinish}>
                Cancel
              </Button>
            )}
          </div>
        </fieldset>
      </form>
    </Card>
  );
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

type Group = { title: string; tone: BadgeTone; tasks: Task[] };

/** Unfinished work by how close the deadline is. */
function groupTasks(tasks: Task[], now = Date.now()): Group[] {
  const sorted = [...tasks].sort((a, b) => Date.parse(a.dueAt) - Date.parse(b.dueAt));
  if (sorted.every((t) => t.status === "done"))
    return [{ title: "Finished", tone: "done", tasks: sorted.reverse() }];
  const late = (t: Task) => t.overdue || Date.parse(t.dueAt) < now;
  const soon = (t: Task) => !late(t) && Date.parse(t.dueAt) - now < WEEK;
  const groups: Group[] = [
    { title: "Overdue", tone: "late", tasks: sorted.filter(late) },
    { title: "This week", tone: "soon", tasks: sorted.filter(soon) },
    { title: "Later", tone: "later", tasks: sorted.filter((t) => !late(t) && !soon(t)) },
  ];
  return groups.filter((g) => g.tasks.length > 0);
}

function Row({
  task,
  tone,
  onEdit,
  onDeleted,
}: {
  task: Task;
  tone: BadgeTone;
  onEdit: () => void;
  onDeleted: () => void;
}) {
  const queryClient = useQueryClient();
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["tasks"] }),
      queryClient.invalidateQueries({ queryKey: ["notifications"] }),
    ]);
  const toggle = useMutation({
    mutationFn: () => tasksApi.setStatus(task._id, task.status === "done" ? "pending" : "done"),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: () => tasksApi.remove(task._id),
    onSuccess: () => {
      onDeleted();
      return refresh();
    },
  });
  const done = task.status === "done";
  const due = dueLabel(task.dueAt);

  return (
    <li className="flex flex-wrap items-start gap-3 rounded-2xl sm:flex-nowrap border border-line p-3 transition-colors hover:border-pri">
      <input
        type="checkbox"
        checked={done}
        disabled={toggle.isPending || remove.isPending}
        onChange={() => toggle.mutate()}
        aria-label={`Mark "${task.title}" as ${done ? "not done" : "done"}`}
        className="mt-3.5 size-5 shrink-0 cursor-pointer accent-[var(--btn)]"
      />
      <DateBadge iso={task.dueAt} tone={tone} />
      <div className="min-w-0 flex-1">
        <div className={cn("font-semibold break-words", done && "text-mute line-through")}>
          {task.title}
        </div>
        <div className="text-sm text-mute">
          {task.subject ? `${task.subject} · ` : ""}
          {when(task.dueAt)}
        </div>
        {!done && (
          <div className={cn("text-sm font-medium", due.urgent ? "text-warn" : "text-pri")}>
            {due.text}
          </div>
        )}
        {task.notes && (
          <p className="mt-1 text-sm break-words whitespace-pre-wrap text-mute">{task.notes}</p>
        )}
        {(toggle.isError || remove.isError) && (
          <div role="alert" className="text-sm font-medium text-warn">
            Could not save. Try again.
          </div>
        )}
      </div>
      <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
        <button
          type="button"
          aria-label={`Edit "${task.title}"`}
          disabled={remove.isPending}
          onClick={onEdit}
          className="cursor-pointer px-2 text-sm font-semibold text-pri"
        >
          Edit
        </button>
        <button
          type="button"
          aria-label={`Delete "${task.title}"`}
          disabled={remove.isPending || toggle.isPending}
          onClick={() => {
            if (window.confirm(`Delete "${task.title}"?`)) remove.mutate();
          }}
          className="cursor-pointer rounded-lg px-2 text-lg leading-6 text-mute hover:bg-warnbg hover:text-warn"
        >
          ×
        </button>
      </div>
    </li>
  );
}

/** Assignment tracker (F-43). */
export default function AssignmentsPage() {
  usePageMeta("Assignments - EngiMate", "Your assignments and deadlines.");
  const [tab, setTab] = useState<TaskFilter>("pending");
  const [editing, setEditing] = useState<Task | null>(null);
  const tasks = useQuery({ queryKey: ["tasks", tab], queryFn: () => tasksApi.list(tab) });
  const shown = tasks.data ?? [];
  const overdue = shown.filter((t) => t.overdue).length;
  const tabs = [
    { key: "pending" as const, label: "To do" },
    { key: "overdue" as const, label: "Overdue" },
    { key: "done" as const, label: "Done" },
  ];

  return (
    <div className="mt-6 grid items-start gap-5 xl:grid-cols-[2fr_3fr]">
      <TaskForm key={editing?._id ?? "new"} task={editing} onFinish={() => setEditing(null)} />
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardHeader icon="check" title="Assignments" />
          <div className="flex flex-wrap gap-1.5">
            {tabs.map((t) => (
              <button
                key={t.key}
                type="button"
                aria-pressed={tab === t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold",
                  tab === t.key
                    ? "border-transparent bg-brand text-white"
                    : "border-line text-mute hover:bg-soft",
                )}
              >
                {t.label}
                {tab === t.key && tasks.data ? ` (${shown.length})` : ""}
              </button>
            ))}
          </div>
        </div>
        {overdue > 0 && tab === "pending" && (
          <p className="mt-3 rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
            {overdue === 1 ? "1 assignment is overdue." : `${overdue} assignments are overdue.`}
          </p>
        )}
        {tasks.isError ? (
          <div className="mt-3">
            <p role="alert" className="mb-3 font-medium text-warn">
              Could not load your assignments.
            </p>
            <Button onClick={() => void tasks.refetch()}>Try again</Button>
          </div>
        ) : !tasks.data ? (
          <p className="mt-3 text-mute">Loading…</p>
        ) : shown.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line p-6 text-center text-sm text-mute">
            {tab === "pending"
              ? "Nothing to do. Add an assignment when you get one."
              : tab === "overdue"
                ? "No overdue assignments."
                : "Nothing finished yet."}
          </p>
        ) : (
          groupTasks(shown).map((group) => (
            <section key={group.title} className="mt-5">
              <h3
                className={cn(
                  "mb-2 text-sm font-bold",
                  group.tone === "late" ? "text-warn" : "text-pri",
                )}
              >
                {group.title} <span className="text-mute">({group.tasks.length})</span>
              </h3>
              <ul className="space-y-2.5">
                {group.tasks.map((t) => (
                  <Row
                    key={t._id}
                    task={t}
                    tone={group.tone}
                    onEdit={() => setEditing(t)}
                    onDeleted={() =>
                      setEditing((current) => (current?._id === t._id ? null : current))
                    }
                  />
                ))}
              </ul>
            </section>
          ))
        )}
      </Card>
    </div>
  );
}
