import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button, Card, CardHeader, Input, Select } from "@/components/ui";
import { plannerApi, type AttendanceFilters, type AttendanceRecord, type Status } from "./api";

const pageSize = 20;

function Records() {
  const [filters, setFilters] = useState<AttendanceFilters>({});
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const [filterError, setFilterError] = useState("");
  const queryClient = useQueryClient();
  const records = useQuery({
    queryKey: ["planner", "records", filters],
    queryFn: () => plannerApi.records(filters),
  });
  const refresh = () =>
    Promise.all(
      ["records", "today", "summary"].map((key) =>
        queryClient.invalidateQueries({ queryKey: ["planner", key] }),
      ),
    );
  const change = useMutation({
    mutationFn: ({ record, status }: { record: AttendanceRecord; status?: Status }) =>
      status
        ? plannerApi.mark({
            subject: record.subject,
            date: record.date,
            start: record.start || undefined,
            status,
          })
        : plannerApi.remove(record._id),
    onSuccess: refresh,
  });

  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const subject = String(fields.get("subject") ?? "").trim();
    const from = String(fields.get("from") ?? "");
    const to = String(fields.get("to") ?? "");
    if (from && to && from > to) {
      setFilterError("The end date must be on or after the start date.");
      return;
    }
    setFilterError("");
    setVisibleCount(pageSize);
    setFilters({ subject, from, to });
  }

  return (
    <div className="mt-4 space-y-4">
      <form
        onSubmit={search}
        className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
      >
        <Input label="Filter by subject" name="subject" maxLength={80} />
        <Input label="From" name="from" type="date" />
        <Input label="To" name="to" type="date" />
        <Button type="submit" variant="outline">
          Filter records
        </Button>
      </form>
      {filterError && (
        <p role="alert" className="text-sm text-warn">
          {filterError}
        </p>
      )}
      {change.isError && (
        <p role="alert" className="text-sm text-warn">
          {change.error.message}
        </p>
      )}
      {records.isPending && (
        <p role="status" className="text-sm text-mute">
          Loading attendance records…
        </p>
      )}
      {records.isError && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-warn">
            Could not load attendance records.
          </p>
          <Button variant="outline" onClick={() => void records.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {records.data?.length === 0 && (
        <p className="text-sm text-mute">No attendance records found.</p>
      )}
      {records.data && records.data.length > 0 && (
        <ul className="divide-y divide-line">
          {records.data.slice(0, visibleCount).map((record) => (
            <li key={record._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{record.subject}</p>
                <p className="text-sm text-mute">
                  {record.date}
                  {record.start && ` · ${record.start}`}
                </p>
              </div>
              <Select
                label="Attendance status"
                aria-label={`Attendance for ${record.subject}, ${record.date}${record.start ? ` at ${record.start}` : ""}`}
                value={record.status}
                disabled={change.isPending}
                onChange={(event) =>
                  change.mutate({ record, status: event.target.value as Status })
                }
              >
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="cancelled">No class</option>
              </Select>
              <Button
                variant="ghost"
                disabled={change.isPending}
                aria-label={`Delete attendance for ${record.subject}, ${record.date}`}
                onClick={() => {
                  if (window.confirm(`Delete this attendance record for ${record.subject}?`))
                    change.mutate({ record });
                }}
              >
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
      {records.data && visibleCount < records.data.length && (
        <Button variant="outline" onClick={() => setVisibleCount((count) => count + pageSize)}>
          Show more records
        </Button>
      )}
    </div>
  );
}

export function AttendanceHistory() {
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <CardHeader
        icon="book"
        title="Attendance history"
        aside={
          <Button
            variant="outline"
            className="whitespace-nowrap"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? "Hide records" : "View records"}
          </Button>
        }
      />
      {open && <Records />}
    </Card>
  );
}
