import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button, Card, cn, IconTile } from "@/components/ui";
import { tasksApi } from "@/features/assignments/api";
import { Pills } from "@/features/tools/kit";
import { usePageMeta } from "@/lib/usePageMeta";

const SHOW = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
] as const;

/** Every reminder in one place (F-79). */
export default function NotificationsPage() {
  usePageMeta("Notifications - EngiMate", "Your reminders.");
  const client = useQueryClient();
  const [show, setShow] = useState<"all" | "unread">("all");
  const list = useQuery({ queryKey: ["notifications"], queryFn: tasksApi.notifications });
  const read = useMutation({
    mutationFn: (id?: string) => (id ? tasksApi.read(id) : tasksApi.readAll()),
    onSuccess: () => client.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const shown = (list.data ?? []).filter((n) => show === "all" || !n.readAt);
  const error = list.error ?? read.error;

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Pills label="Show" options={SHOW} value={show} onChange={setShow} />
        <Button
          variant="outline"
          disabled={read.isPending || !list.data?.some((n) => !n.readAt)}
          onClick={() => read.mutate(undefined)}
        >
          Mark all read
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold text-warn">
          {error.message}
        </p>
      )}
      {list.data && shown.length === 0 && (
        <Card className="border-dashed text-center">
          <p className="text-sm text-mute">Nothing here. Reminders arrive before your deadlines.</p>
        </Card>
      )}
      <ul className="space-y-3">
        {shown.map((n) => (
          <li key={n._id}>
            <Card className={cn("flex items-center gap-4 p-4", !n.readAt && "border-pri")}>
              <IconTile name="bell" tone={n.readAt ? "soft" : "amber"} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{n.title}</p>
                {n.body && <p className="text-sm text-mute">{n.body}</p>}
                <p className="text-xs text-mute">{new Date(n.createdAt).toLocaleString("en-IN")}</p>
              </div>
              {!n.readAt && (
                <Button variant="ghost" onClick={() => read.mutate(n._id)}>
                  Mark read
                </Button>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
