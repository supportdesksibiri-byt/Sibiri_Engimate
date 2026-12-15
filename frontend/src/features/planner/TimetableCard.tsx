import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Card, CardHeader, cn, Input, Select } from "@/components/ui";
import { ApiRequestError } from "@/lib/api-client";
import { download } from "@/features/tools/kit";
import { plannerApi, type Class } from "./api";
import { toIcs } from "./ics";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** The API explains validation problems (such as overlapping classes) in `details`. */
const explain = (error: Error) => {
  const details = error instanceof ApiRequestError ? error.details : undefined;
  return (Array.isArray(details) && (details[0] as { message?: string })?.message) || error.message;
};

const today = () => String(new Date().getDay() || 7);

/** One colour per subject, so the same subject is easy to spot across the week. */
const STRIPES = ["border-l-pri", "border-l-amb", "border-l-ok", "border-l-fuchsia-500"];

export function TimetableCard({ classes }: { classes: Class[] }) {
  const queryClient = useQueryClient();
  const save = useMutation({
    mutationFn: plannerApi.saveTimetable,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["planner"] }),
  });
  const [form, setForm] = useState({ subject: "", day: today(), start: "", end: "", room: "" });
  const [editing, setEditing] = useState<Pick<Class, "day" | "start"> | null>(null);
  const [problem, setProblem] = useState("");
  const formBox = useRef<HTMLFormElement>(null);
  const subjects = [...new Set(classes.map((c) => c.subject))].sort();
  const todayNumber = Number(today());
  // Sunday only gets a column when something is on it
  const week = classes.some((c) => c.day === 7) ? DAYS : DAYS.slice(0, 6);
  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setProblem("");
    save.reset();
  };

  const matches = (entry: Class) =>
    editing !== null && entry.day === editing.day && entry.start === editing.start;

  function reset() {
    setForm((f) => ({ ...f, subject: "", start: "", end: "", room: "" }));
    setEditing(null);
    setProblem("");
  }

  function saveClass(e: FormEvent) {
    e.preventDefault();
    const subject = form.subject.trim();
    if (!subject || !form.start || !form.end)
      return setProblem("Enter the subject, start time and end time.");
    if (form.end <= form.start) return setProblem("End time must be after start time.");
    if (editing && !classes.some(matches))
      return setProblem("This class was removed. Cancel the edit to add a new class.");
    const entry = {
      subject,
      day: Number(form.day),
      start: form.start,
      end: form.end,
      ...(form.room.trim() && { room: form.room.trim() }),
    };
    save.mutate(
      editing
        ? classes.map((current) => (matches(current) ? entry : current))
        : [...classes, entry],
      { onSuccess: reset },
    );
  }

  const error = problem || (save.isError ? explain(save.error) : "");

  return (
    <Card>
      <CardHeader
        icon="cal"
        title="Weekly timetable"
        aside={
          classes.length > 0 && (
            <span className="flex items-center gap-3">
              <span className="hidden text-mute sm:inline">
                {classes.length} {classes.length === 1 ? "class" : "classes"} a week
              </span>
              <button
                type="button"
                onClick={() => download("timetable.ics", toIcs(classes), "text/calendar")}
                className="cursor-pointer font-semibold text-pri"
              >
                Add to calendar
              </button>
            </span>
          )
        }
      />

      {classes.length > 0 && (
        <div className="mt-4 grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] items-start gap-3">
          {week.map((day, i) => {
            const ofDay = classes
              .filter((c) => c.day === i + 1)
              .sort((x, y) => x.start.localeCompare(y.start));
            const isToday = i + 1 === todayNumber;
            return (
              <section
                key={day}
                className={cn(
                  "rounded-2xl border p-2.5",
                  isToday ? "border-pri bg-soft" : "border-line bg-bg",
                )}
              >
                <h3 className="flex items-center justify-between gap-2 px-1 text-sm font-bold text-pri">
                  {day}
                  {isToday && (
                    <span className="rounded-full bg-sun px-2 py-0.5 text-[11px] text-onamb">
                      Today
                    </span>
                  )}
                </h3>
                {ofDay.length === 0 ? (
                  <p className="px-1 py-3 text-xs text-mute">Free</p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {ofDay.map((c) => (
                      <li
                        key={c.start}
                        className={cn(
                          "rounded-xl border border-l-4 border-line bg-card p-2.5 text-sm",
                          STRIPES[subjects.indexOf(c.subject) % STRIPES.length],
                        )}
                      >
                        <div className="text-xs font-semibold text-mute">
                          {c.start} - {c.end}
                        </div>
                        <div className="font-semibold break-words">{c.subject}</div>
                        {c.room && <div className="text-xs text-mute">{c.room}</div>}
                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            aria-label={`Edit ${c.subject} on ${day} at ${c.start}`}
                            disabled={save.isPending}
                            className="cursor-pointer text-xs font-semibold text-pri hover:underline"
                            onClick={() => {
                              save.reset();
                              setProblem("");
                              setEditing({ day: c.day, start: c.start });
                              setForm({
                                subject: c.subject,
                                day: String(c.day),
                                start: c.start,
                                end: c.end,
                                room: c.room ?? "",
                              });
                              formBox.current?.scrollIntoView?.({
                                behavior: "smooth",
                                block: "nearest",
                              });
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${c.subject} on ${day} at ${c.start}`}
                            disabled={save.isPending}
                            onClick={() =>
                              save.mutate(
                                classes.filter((other) => other !== c),
                                {
                                  onSuccess: () => {
                                    if (matches(c)) reset();
                                  },
                                },
                              )
                            }
                            className="cursor-pointer rounded-lg px-1.5 text-lg leading-5 text-mute hover:bg-warnbg hover:text-warn"
                          >
                            ×
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
        </div>
      )}

      <form
        ref={formBox}
        onSubmit={saveClass}
        noValidate
        className="mt-5 scroll-mt-24 border-t border-line pt-5"
      >
        <h3 className="mb-3 font-display font-semibold">
          {editing ? "Edit class" : "Add a class"}
        </h3>
        <fieldset disabled={save.isPending} className="space-y-3">
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <Input
              label="Subject"
              maxLength={80}
              value={form.subject}
              onChange={(e) => set("subject", e.target.value)}
            />
            <Select label="Day" value={form.day} onChange={(e) => set("day", e.target.value)}>
              {DAYS.map((day, i) => (
                <option key={day} value={i + 1}>
                  {day}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid items-start gap-3 sm:grid-cols-3">
            <Input
              label="Starts"
              type="time"
              value={form.start}
              onChange={(e) => set("start", e.target.value)}
            />
            <Input
              label="Ends"
              type="time"
              value={form.end}
              onChange={(e) => set("end", e.target.value)}
            />
            <Input
              label="Room (optional)"
              maxLength={40}
              value={form.room}
              onChange={(e) => set("room", e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" loading={save.isPending}>
              {editing ? "Save class" : "Add class"}
            </Button>
            {editing && (
              <Button
                variant="outline"
                onClick={() => {
                  save.reset();
                  reset();
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </fieldset>
      </form>
    </Card>
  );
}
