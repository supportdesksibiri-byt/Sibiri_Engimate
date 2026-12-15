import { useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Icon } from "@/components/brand/Icon";
import { Button, Card, cn, Input, PageHeader, Select } from "@/components/ui";
import { usePageMeta } from "@/lib/usePageMeta";
import type { Role } from "@/shared";
import { AddTeacher } from "./AddTeacher";
import { adminUsersApi, PAGE_SIZE, type StatusFilter } from "./api";
import { UserRow } from "./UserRow";

const FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "", label: "Everyone" },
  { value: "pending", label: "Waiting for approval" },
  { value: "active", label: "Active" },
  { value: "suspended", label: "Suspended" },
  { value: "archived", label: "Archived" },
];

/** User directory, approvals, suspend/archive moderation, and CSV export (F-04, F-81). */
export default function UsersAdminPage() {
  usePageMeta("Users - EngiMate", "Approve, suspend, archive, and export accounts.");
  const [status, setStatus] = useState<StatusFilter>("");
  const [role, setRole] = useState<Role | "">("");
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  // Search once typing stops, not on every key.
  useEffect(() => {
    const timer = setTimeout(() => setSearch(text.trim()), 400);
    return () => clearTimeout(timer);
  }, [text]);

  const users = useInfiniteQuery({
    queryKey: ["admin", "users", search, status, role],
    queryFn: ({ pageParam }) =>
      role
        ? adminUsersApi.list(search, status, pageParam, role)
        : adminUsersApi.list(search, status, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last, pages) => (last.length === PAGE_SIZE ? pages.length + 1 : undefined),
  });
  const list = users.data?.pages.flat();

  async function handleExport() {
    setExporting(true);
    setExportError("");
    try {
      const blob = await adminUsersApi.exportCsv(
        search,
        status,
        role || undefined,
      );
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "engimate-users.csv";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : "Could not export users.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon="users"
        title="Users"
        hint="View registered students & teachers, approve accounts, suspend, archive, and export."
        back={{ to: "/admin", label: "← Admin home" }}
      />

      <Card className="space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <AddTeacher />
          <Button
            variant="outline"
            loading={exporting}
            onClick={() => void handleExport()}
            className="gap-2"
          >
            <Icon name="briefcase" size={16} />
            Export CSV
          </Button>
        </div>

        {exportError && (
          <p role="alert" className="text-sm font-medium text-warn">
            {exportError}
          </p>
        )}

        <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
          <Input
            label="Search by name or email"
            icon="search"
            type="search"
            maxLength={80}
            placeholder="Search student or teacher..."
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Select
            label="Account role"
            value={role}
            onChange={(event) => setRole(event.target.value as Role | "")}
          >
            <option value="">All roles</option>
            <option value="student">Student</option>
            <option value="mentor">Mentor</option>
            <option value="teacher">Teacher</option>
            <option value="collegeAdmin">College admin</option>
            <option value="platformAdmin">Platform admin</option>
          </Select>
        </div>

        <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => setStatus(f.value)}
              className={cn(
                "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-semibold transition",
                status === f.value
                  ? "border-transparent bg-brand text-white shadow-sm"
                  : "border-line bg-bg/60 text-mute hover:bg-soft hover:text-pri",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </Card>

      {users.isError ? (
        <Card>
          <p role="alert" className="mb-3 font-medium text-warn">
            Could not load the users.
          </p>
          <Button onClick={() => void users.refetch()}>Try again</Button>
        </Card>
      ) : !list ? (
        <p className="text-mute">Loading…</p>
      ) : list.length === 0 ? (
        <Card>
          <p className="text-sm text-mute">
            {status === "pending" && !search
              ? "Nobody is waiting for approval."
              : status === "archived" && !search
                ? "No archived accounts."
                : status === "suspended" && !search
                  ? "No suspended accounts."
                  : "No users found."}
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1 text-xs font-medium text-mute">
            <span>
              Showing <strong className="text-ink">{list.length}</strong> account
              {list.length === 1 ? "" : "s"}
            </span>
          </div>
          <div className="overflow-x-auto rounded-[22px] border border-line bg-card shadow-glow">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead className="border-b border-line bg-bg2/90 text-[11px] font-bold tracking-[0.08em] text-mute uppercase">
                <tr>
                  <th scope="col" className="border-r border-line px-4 py-3.5">
                    User
                  </th>
                  <th scope="col" className="border-r border-line px-4 py-3.5">
                    Role
                  </th>
                  <th scope="col" className="border-r border-line px-4 py-3.5">
                    Academic / Dept
                  </th>
                  <th scope="col" className="border-r border-line px-4 py-3.5">
                    Status
                  </th>
                  <th scope="col" className="border-r border-line px-4 py-3.5">
                    Activity
                  </th>
                  <th scope="col" className="px-4 py-3.5">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((u) => (
                  <UserRow key={u._id} user={u} />
                ))}
              </tbody>
            </table>
          </div>
          {users.hasNextPage && (
            <Button
              variant="outline"
              disabled={users.isFetchingNextPage}
              onClick={() => void users.fetchNextPage()}
            >
              Show more
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
