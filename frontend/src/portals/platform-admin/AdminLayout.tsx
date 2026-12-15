import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { cn, IconTile } from "@/components/ui";
import { NotificationBell } from "@/features/assignments/NotificationBell";
import { useAuth } from "@/features/auth/AuthProvider";
import { SECTIONS } from "@/portals/student/tabs";
import { adminOverviewApi, type AdminOverview } from "./api";
import {
  ADMIN_NAV,
  ADMIN_NAV_GROUPS,
  toAdminWorkspacePath,
  toStudentPath,
  type AdminNavItem,
} from "./nav";

const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "EM";

function badgeCount(item: AdminNavItem, overview?: AdminOverview): number {
  if (!overview || !item.badge) return 0;
  return item.badge === "pendingApprovals"
    ? overview.users.pendingApprovals
    : overview.community.totalReports;
}

function AdminSidebar({
  overview,
  onNavigate,
}: {
  overview?: AdminOverview;
  onNavigate?: () => void;
}) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const normalizedPath = pathname.startsWith("/student") ? toAdminWorkspacePath(pathname) : pathname;
  const pending = overview?.users.pendingApprovals ?? 0;
  const reports = overview?.community.totalReports ?? 0;
  const attentionTotal = pending + reports;

  return (
    <div className="flex h-full flex-col gap-2 p-4">
      <div className="flex items-center justify-between gap-2 px-2 pb-4">
        <Logo to="/admin" size="sm" />
        <span className="rounded-full bg-soft px-2.5 py-1 text-[10px] font-bold tracking-[0.12em] text-pri uppercase">
          Admin
        </span>
      </div>

      <nav aria-label="Admin navigation" className="flex flex-col gap-4">
        {ADMIN_NAV_GROUPS.map((group, idx) => (
          <div key={group.title ?? idx} className="flex flex-col gap-1">
            {group.title && (
              <div className="px-3 pb-1 text-[11px] font-bold tracking-[0.12em] text-mute/70 uppercase">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const count = badgeCount(item, overview);
              const matched = item.end
                ? normalizedPath === item.to
                : normalizedPath === item.to || normalizedPath.startsWith(`${item.to}/`);
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  className={() =>
                    cn(
                      "group flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] no-underline transition",
                      matched
                        ? "bg-brand font-semibold text-white shadow-glow"
                        : "font-medium text-mute hover:translate-x-0.5 hover:bg-soft hover:text-pri",
                    )
                  }
                >
                  <Icon name={item.icon} size={18} fill="currentColor" fillOpacity={0.16} />
                  <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  {count > 0 && (
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                        matched
                          ? "bg-white/20 text-white"
                          : item.badge === "totalReports"
                            ? "bg-warnbg text-warn"
                            : "bg-amb text-onamb",
                      )}
                    >
                      {count}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="mt-auto space-y-3 pt-6">
        <div className="relative overflow-hidden rounded-2xl bg-deep p-4 text-white">
          <div
            aria-hidden="true"
            className="absolute -top-8 -right-8 size-24 rounded-full bg-[#ffb300]/15"
          />
          <div className="relative">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.12em] text-[#ffc94d] uppercase">
              <span
                className={cn(
                  "size-2 rounded-full",
                  attentionTotal > 0 ? "animate-pulse-soft bg-[#ffb300]" : "bg-[#6ee7a8]",
                )}
              />
              {attentionTotal > 0 ? "Action queue" : "System healthy"}
            </div>
            <p className="mt-1.5 text-[13px] leading-snug text-[#e6d6f5]">
              {attentionTotal > 0
                ? `${pending} approval${pending === 1 ? "" : "s"} · ${reports} report${reports === 1 ? "" : "s"} awaiting review.`
                : "All moderation queues and approvals are clear."}
            </p>
            <Link
              to={pending > 0 ? "/admin/users" : reports > 0 ? "/admin/community" : "/admin/users"}
              onClick={onNavigate}
              className="mt-3 inline-flex items-center gap-1.5 rounded-[10px] bg-[#ffb300] px-3 py-1.5 text-[12.5px] font-bold text-onamb no-underline transition hover:brightness-105"
            >
              {pending > 0
                ? "Review approvals"
                : reports > 0
                  ? "Check reports"
                  : "Manage users"}
              <Icon name="arrow" size={14} strokeWidth={2.4} />
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-2.5 rounded-xl border border-line bg-bg2/60 px-3 py-2.5">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-btn font-display text-xs font-bold text-white"
          >
            {initials(user?.name)}
          </span>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-semibold text-ink">{user?.name}</div>
            <div className="truncate text-xs text-mute">{user?.email}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void logout().then(() => navigate("/login", { replace: true }))}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14.5px] font-medium text-mute transition hover:bg-soft hover:text-pri"
        >
          <Icon name="logout" size={18} />
          {t("nav.logout")}
        </button>
      </div>
    </div>
  );
}

/** Sidebar shell for the Platform Admin portal (includes full student feature parity). */
export default function AdminLayout() {
  const { i18n } = useTranslation();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const overview = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: adminOverviewApi.get,
    staleTime: 30_000,
  });

  const isWorkspaceRoute =
    pathname.startsWith("/admin/workspace") || pathname.startsWith("/student");
  const studentEquivalent = toStudentPath(pathname);
  const tabs = isWorkspaceRoute
    ? SECTIONS.find((list) => list.some((tab) => tab.to === studentEquivalent))
    : undefined;
  const activeNav =
    ADMIN_NAV.find((item) => {
      const target = pathname.startsWith("/student") ? toAdminWorkspacePath(pathname) : pathname;
      return item.end
        ? target === item.to
        : target === item.to || target.startsWith(`${item.to}/`);
    }) ?? ADMIN_NAV[0]!;

  return (
    <div className="flex min-h-screen bg-bg text-ink">
      <aside className="sticky top-0 hidden h-screen w-[272px] shrink-0 overflow-y-auto border-r border-line bg-card lg:block print:hidden">
        <AdminSidebar overview={overview.data} />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] animate-pop overflow-y-auto border-r border-line bg-card shadow-glow-lg">
            <AdminSidebar overview={overview.data} onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-card/90 backdrop-blur print:hidden">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setOpen(true)}
                aria-label="Open menu"
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-bg2 text-ink lg:hidden"
              >
                <Icon name="menu" size={19} />
              </button>
              <div className="flex min-w-0 items-center gap-2 text-sm">
                <span className="hidden rounded-full bg-soft px-2.5 py-1 text-xs font-bold text-pri sm:inline-block">
                  Platform admin
                </span>
                <span className="hidden text-mute sm:inline" aria-hidden="true">
                  /
                </span>
                <span className="truncate font-display font-semibold text-ink">
                  {activeNav.label}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 text-sm">
              <form
                role="search"
                className="hidden h-9 w-48 items-center gap-2 rounded-xl border border-line bg-bg2 px-3 md:flex lg:w-56"
                onSubmit={(event) => {
                  event.preventDefault();
                  const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
                  if (q.length >= 2)
                    navigate(`/admin/workspace/search?${new URLSearchParams({ q })}`);
                }}
              >
                <input
                  name="q"
                  aria-label="Search EngiMate"
                  type="search"
                  required
                  minLength={2}
                  maxLength={100}
                  placeholder="Search EngiMate…"
                  className="w-full border-0 bg-transparent text-xs text-ink outline-none placeholder:text-mute"
                />
                <button
                  type="submit"
                  aria-label="Search"
                  className="cursor-pointer rounded p-0.5 text-mute hover:text-pri"
                >
                  <Icon name="search" size={15} />
                </button>
              </form>
              {overview.data && overview.data.users.pendingApprovals > 0 && (
                <Link
                  to="/admin/users"
                  className="hidden items-center gap-1.5 rounded-full bg-amb px-3 py-1 text-xs font-bold text-onamb no-underline transition hover:brightness-105 xl:inline-flex"
                >
                  {overview.data.users.pendingApprovals} pending
                </Link>
              )}
              <select
                aria-label="Language"
                className="rounded-xl border border-line bg-bg2 px-2.5 py-1.5 text-xs font-semibold text-ink"
                value={i18n.language}
                onChange={(e) => {
                  localStorage.setItem("em_lang", e.target.value);
                  void i18n.changeLanguage(e.target.value);
                }}
              >
                <option value="en">EN</option>
                <option value="bn">বাং</option>
                <option value="hi">हिं</option>
              </select>
              <ThemeToggle />
              <NotificationBell />
              <div className="hidden items-center gap-2 pl-1 sm:flex">
                <span
                  aria-hidden="true"
                  className="flex size-9 items-center justify-center rounded-full bg-btn font-display text-xs font-bold text-white"
                >
                  {initials(user?.name)}
                </span>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">
          {isWorkspaceRoute && activeNav.to !== "/admin/workspace" && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 print:hidden">
              <div className="flex items-center gap-3">
                <IconTile name={activeNav.icon} tone="brand" size={44} />
                <div>
                  <h1 className="font-display text-2xl leading-tight font-bold tracking-tight">
                    {activeNav.label}
                  </h1>
                  <p className="text-sm text-mute">{activeNav.hint}</p>
                </div>
              </div>
              <Link
                to="/admin"
                className="text-xs font-semibold text-pri no-underline hover:underline"
              >
                ← Admin home
              </Link>
            </div>
          )}

          {tabs && (
            <nav aria-label="Section pages" className="mb-5 overflow-x-auto print:hidden">
              <ul className="flex gap-2">
                {tabs.map((tab) => {
                  const target = pathname.startsWith("/student")
                    ? tab.to
                    : toAdminWorkspacePath(tab.to);
                  return (
                    <li key={tab.to}>
                      <NavLink
                        to={target}
                        end
                        className={({ isActive }) =>
                          cn(
                            "block rounded-full border px-4 py-1.5 text-sm font-semibold whitespace-nowrap no-underline",
                            isActive
                              ? "border-transparent bg-brand text-white"
                              : "border-line bg-card text-mute hover:text-pri",
                          )
                        }
                      >
                        {tab.label}
                      </NavLink>
                    </li>
                  );
                })}
              </ul>
            </nav>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
