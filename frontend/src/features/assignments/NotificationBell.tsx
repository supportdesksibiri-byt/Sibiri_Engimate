import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Icon } from "@/components/brand/Icon";
import { cn } from "@/components/ui";
import { tasksApi } from "./api";

/** The bell in the student header: assignment reminders, with a count of unread ones. */
export function NotificationBell() {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const { data = [], isError } = useQuery({
    queryKey: ["notifications"],
    queryFn: tasksApi.notifications,
    refetchInterval: 60_000,
  });
  const read = useMutation({
    mutationFn: (id?: string) => (id ? tasksApi.read(id) : tasksApi.readAll()),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });
  const unread = data.filter((n) => !n.readAt).length;

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const escape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    // on phones the panel is placed against the screen, so it cannot run off the side
    <div ref={box} className="sm:relative">
      <button
        type="button"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="relative flex size-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-card"
      >
        <Icon name="bell" />
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-amb px-1 text-xs font-bold text-onamb"
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-4 top-32 z-30 rounded-2xl border border-line bg-card p-3 shadow-glow sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between gap-3 px-1">
            <h2 className="font-display font-bold">Reminders</h2>
            {unread > 0 && (
              <button
                type="button"
                disabled={read.isPending}
                onClick={() => read.mutate()}
                className="cursor-pointer text-sm font-semibold text-pri"
              >
                Mark all read
              </button>
            )}
          </div>
          {isError ? (
            <p className="px-1 pt-3 text-sm text-warn">Could not load reminders.</p>
          ) : data.length === 0 ? (
            <p className="px-1 pt-3 text-sm text-mute">
              No reminders yet. You get one 3 days, 1 day and 2 hours before a deadline.
            </p>
          ) : (
            <ul className="mt-2 max-h-80 space-y-1 overflow-y-auto">
              {data.map((n) => (
                <li key={n._id} className={cn("rounded-xl p-2.5 text-sm", !n.readAt && "bg-soft")}>
                  <div className="font-semibold">{n.title}</div>
                  {n.body && <div className="text-mute">{n.body}</div>}
                  {!n.readAt && (
                    <button
                      type="button"
                      disabled={read.isPending}
                      onClick={() => read.mutate(n._id)}
                      aria-label={`Mark ${n.title} as read`}
                      className="mt-1 cursor-pointer text-xs font-semibold text-pri"
                    >
                      Mark read
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          {read.isError && (
            <p role="alert" className="px-1 pt-2 text-sm text-warn">
              Could not mark reminders as read.
            </p>
          )}
          <Link
            to="/student/notifications"
            onClick={() => setOpen(false)}
            className="mt-2 block px-1 text-sm font-semibold text-pri"
          >
            See all reminders
          </Link>
          <Link
            to="/student/assignments"
            onClick={() => setOpen(false)}
            className="mt-2 block px-1 text-sm font-semibold text-pri"
          >
            See all assignments
          </Link>
        </div>
      )}
    </div>
  );
}
