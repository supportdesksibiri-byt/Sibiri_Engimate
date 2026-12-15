import { useState, type FormEvent } from "react";
import { Button, cn } from "@/components/ui";
import { Failed, field, link, useChange } from "@/features/admin-syllabus/parts";
import { adminUsersApi, type AdminUser } from "./api";

const ROLE_NAMES: Record<string, string> = {
  student: "Student",
  teacher: "Teacher",
  mentor: "Mentor",
  collegeAdmin: "College admin",
  platformAdmin: "Platform admin",
};

const ROLE_TONES: Record<string, string> = {
  student: "bg-soft text-pri",
  teacher: "bg-bg2 text-ink",
  mentor: "bg-soft text-pri",
  collegeAdmin: "bg-bg2 text-ink",
  platformAdmin: "bg-brand text-white",
};

function statusOf(user: AdminUser) {
  if (user.deletedAt) return { label: "Archived", tone: "bg-bg2 text-mute border border-line" };
  if (user.blockedAt) return { label: "Suspended", tone: "bg-warnbg text-warn" };
  if (!user.isVerified) return { label: "Email not verified", tone: "bg-bg2 text-mute" };
  if (user.roleApproved === false)
    return { label: "Waiting for approval", tone: "bg-amb text-onamb" };
  return { label: "Active", tone: "bg-[#e7f7ee] text-ok dark:bg-[#143324]" };
}

function academicDetails(user: AdminUser) {
  if (user.role === "teacher") {
    const { department, institution } = user.teacherProfile ?? {};
    const parts = [department, institution].filter(Boolean);
    return parts.length ? parts.join(" · ") : "—";
  }
  const branch =
    typeof user.branchId === "object" && user.branchId?.name
      ? user.branchId.name
      : (user.branchOther ?? "");
  const semester = user.semester
    ? `Sem ${user.semester}`
    : (user.semesterOther ?? "");
  const parts = [branch, semester].filter(Boolean);
  return parts.length ? parts.join(" · ") : "—";
}

function formatDate(iso?: string | null) {
  if (!iso) return "Never";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

const cell = "border-r border-line last:border-r-0 px-4 py-3.5 align-middle";

/** One table row representing a user account and its moderation actions. */
export function UserRow({ user }: { user: AdminUser }) {
  const [action, setAction] = useState<"suspend" | "reject" | null>(null);
  const [reason, setReason] = useState("");
  const [tooShort, setTooShort] = useState(false);
  const change = useChange();

  const status = statusOf(user);
  const archived = Boolean(user.deletedAt);
  const suspended = Boolean(user.blockedAt) && !archived;
  const waiting = user.roleApproved === false && user.isVerified && !suspended && !archived;
  const details = academicDetails(user);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!action) return;
    if (reason.trim().length < 3) return setTooShort(true);
    change.mutate(() => adminUsersApi.stop(user._id, action, reason.trim()), {
      onSuccess: () => {
        setAction(null);
        setReason("");
      },
    });
  };

  return (
    <>
      <tr className="transition-colors hover:bg-soft/30">
        <td className={cell}>
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-[30%] bg-soft font-display text-sm font-bold text-pri"
            >
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <div className="font-semibold text-ink break-words">{user.name}</div>
              <div className="text-xs break-all text-mute">{user.email}</div>
            </div>
          </div>
        </td>

        <td className={cell}>
          <span
            className={cn(
              "inline-block rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
              ROLE_TONES[user.role] ?? "bg-bg2 text-ink",
            )}
          >
            {ROLE_NAMES[user.role] ?? user.role}
          </span>
        </td>

        <td className={cn(cell, "text-sm text-ink")}>{details}</td>

        <td className={cell}>
          <span
            className={cn(
              "inline-block rounded-full px-2.5 py-1 text-xs font-bold whitespace-nowrap",
              status.tone,
            )}
          >
            {status.label}
          </span>
          {suspended && user.blockedReason && (
            <p className="mt-1 max-w-[210px] text-xs leading-snug text-mute">
              Reason: {user.blockedReason}
            </p>
          )}
        </td>

        <td className={cn(cell, "text-xs leading-relaxed whitespace-nowrap text-mute")}>
          <div>
            <span className="font-semibold text-ink">Joined:</span> {formatDate(user.createdAt)}
          </div>
          <div>
            <span className="font-semibold text-ink">Last login:</span>{" "}
            {formatDate(user.lastLoginAt)}
          </div>
        </td>

        <td className={cell}>
          {user.role === "platformAdmin" ? (
            <span className="text-xs font-semibold text-mute">Protected</span>
          ) : archived ? (
            <button
              type="button"
              aria-label={`Restore ${user.name}`}
              disabled={change.isPending}
              className={link}
              onClick={() => change.mutate(() => adminUsersApi.restore(user._id))}
            >
              Restore
            </button>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5">
              {waiting && (
                <>
                  <Button
                    loading={change.isPending}
                    aria-label={`Approve ${user.name}`}
                    className="px-3 py-1.5 text-xs"
                    onClick={() => change.mutate(() => adminUsersApi.approve(user._id))}
                  >
                    Approve
                  </Button>
                  <button
                    type="button"
                    aria-label={`Reject ${user.name}`}
                    className={`${link} text-xs text-warn`}
                    onClick={() => setAction("reject")}
                  >
                    Reject
                  </button>
                </>
              )}
              {suspended ? (
                <button
                  type="button"
                  aria-label={`Unsuspend ${user.name}`}
                  disabled={change.isPending}
                  className={`${link} text-xs`}
                  onClick={() => change.mutate(() => adminUsersApi.unsuspend(user._id))}
                >
                  Unsuspend
                </button>
              ) : (
                !waiting && (
                  <button
                    type="button"
                    aria-label={`Suspend ${user.name}`}
                    disabled={change.isPending}
                    className={`${link} text-xs text-warn`}
                    onClick={() => setAction("suspend")}
                  >
                    Suspend
                  </button>
                )
              )}
              <button
                type="button"
                aria-label={`Archive ${user.name}`}
                disabled={change.isPending}
                className="cursor-pointer text-xs font-semibold text-mute hover:text-ink disabled:opacity-50"
                onClick={() => {
                  if (window.confirm(`Archive ${user.name}'s account? You can restore it later.`)) {
                    change.mutate(() => adminUsersApi.archive(user._id));
                  }
                }}
              >
                Archive
              </button>
            </div>
          )}
          {change.error && !action && <Failed error={change.error} />}
        </td>
      </tr>

      {action && (
        <tr className="bg-bg2/60">
          <td colSpan={6} className="px-4 py-3">
            <form onSubmit={submit}>
              <div className="flex flex-wrap items-center gap-3">
                <input
                  aria-label={`Reason to ${action} ${user.name}`}
                  placeholder={`Why do you want to ${action} ${user.name}?`}
                  autoFocus
                  maxLength={300}
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setTooShort(false);
                  }}
                  className={`${field} min-w-[220px] flex-1 bg-card`}
                />
                <Button type="submit" loading={change.isPending}>
                  {action === "suspend" ? "Suspend account" : "Reject account"}
                </Button>
                <button type="button" className={link} onClick={() => setAction(null)}>
                  Cancel
                </button>
              </div>
              {tooShort && (
                <p role="alert" className="mt-2 text-sm font-medium text-warn">
                  Give a reason.
                </p>
              )}
              <Failed error={change.error} />
            </form>
          </td>
        </tr>
      )}
    </>
  );
}
