import { lazy, Suspense, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { cn, IconTile } from "@/components/ui";
import { NotificationBell } from "@/features/assignments/NotificationBell";
import { useAuth } from "@/features/auth/AuthProvider";
import { STUDENT_NAV, STUDENT_NAV_GROUPS } from "./nav";
import { SECTIONS } from "./tabs";

const AdminLayout = lazy(() => import("@/portals/platform-admin/AdminLayout"));

export const initials = (name = "") =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("") || "EM";

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { logout } = useAuth();
  return (
    <div className="flex h-full flex-col gap-1.5 p-4">
      <div className="px-2 pb-5">
        <Logo to="/student" size="sm" />
      </div>
      <nav aria-label="Student navigation" className="flex flex-col gap-3">
        {STUDENT_NAV_GROUPS.map((group, i) => (
          <div key={i} className="flex flex-col gap-0.5">
            {group.title && (
              <div className="px-3 pb-1 text-[11px] font-bold tracking-[0.12em] text-mute/70 uppercase">
                {group.title}
              </div>
            )}
            {group.items.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                // a section stays lit while one of its tabs is open
                end={n.end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  cn(
                    "group flex items-center gap-3 rounded-xl px-3 py-2 text-[14.5px] no-underline transition",
                    isActive
                      ? "bg-brand font-semibold text-white shadow-glow"
                      : "font-medium text-mute hover:translate-x-0.5 hover:bg-soft hover:text-pri",
                  )
                }
              >
                <Icon name={n.icon} size={19} fill="currentColor" fillOpacity={0.16} />
                {n.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <div className="mt-auto space-y-3 pt-6">
        <div className="rounded-2xl bg-deep p-4 text-white">
          <div className="font-display text-[15px] font-bold">Go offline</div>
          <div className="my-1.5 mb-3 text-[13px] leading-snug text-[#e6d6f5]">
            Install the desktop app to use AI without internet.
          </div>
          <button
            type="button"
            disabled
            title="Desktop app coming soon"
            className="cursor-not-allowed rounded-[10px] bg-[#ffb300] px-3.5 py-2 text-[13px] font-bold text-onamb opacity-90"
          >
            Desktop app · soon
          </button>
        </div>
        <button
          type="button"
          onClick={() => void logout()}
          className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium text-mute hover:bg-soft"
        >
          <Icon name="logout" />
          Log out
        </button>
      </div>
    </div>
  );
}

export default function StudentLayout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  if (user?.role === "platformAdmin") {
    return (
      <Suspense fallback={null}>
        <AdminLayout />
      </Suspense>
    );
  }
  // Home has its own welcome banner, so it gets no page title here
  const tabs = SECTIONS.find((list) => list.some((t) => t.to === pathname));
  const current = tabs?.[0]!.to ?? pathname;
  const page =
    STUDENT_NAV.find((n) => n.to === current && n.to !== "/student") ??
    (pathname === "/student/search"
      ? ({ label: "Search", icon: "search", hint: "Find anything" } as const)
      : pathname === "/student/notifications"
        ? ({ label: "Notifications", icon: "bell", hint: "Your reminders" } as const)
        : undefined);

  return (
    <div className="flex min-h-screen bg-bg text-ink">
      <aside className="sticky top-0 hidden h-screen print:!hidden w-[260px] shrink-0 overflow-y-auto border-r border-line bg-card lg:block">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[270px] animate-pop overflow-y-auto bg-card">
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1 px-4 pt-5 pb-10 sm:px-8 sm:pt-6">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 print:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-card lg:hidden"
          >
            <Icon name="menu" />
          </button>
          {/* on phones the page title drops to its own line under the buttons */}
          {page && <div className="flex-1 sm:hidden" />}
          <div
            className={cn(
              "flex flex-1 items-center gap-3",
              page && "min-w-[200px] max-sm:order-last max-sm:w-full max-sm:flex-none",
            )}
          >
            {page && (
              <>
                <IconTile name={page.icon} tone="brand" size={46} className="max-sm:hidden" />
                <div className="min-w-0">
                  <h1 className="font-display text-2xl leading-tight font-bold tracking-tight">
                    {page.label}
                  </h1>
                  <p className="text-sm text-mute">{page.hint}</p>
                </div>
              </>
            )}
          </div>
          <form
            role="search"
            className="hidden h-11 flex-[0_1_300px] items-center gap-2.5 rounded-xl border border-line bg-card px-3.5 md:flex"
            onSubmit={(event) => {
              event.preventDefault();
              const q = String(new FormData(event.currentTarget).get("q") ?? "").trim();
              if (q.length >= 2) navigate(`/student/search?${new URLSearchParams({ q })}`);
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
              className="w-full border-0 bg-transparent text-sm text-ink outline-none placeholder:text-mute"
            />
            <button
              type="submit"
              aria-label="Search"
              className="rounded p-1 text-mute hover:text-pri"
            >
              <Icon name="search" size={18} />
            </button>
          </form>
          <ThemeToggle />
          <NotificationBell />
          <div className="flex items-center gap-2.5">
            <span className="flex size-11 items-center justify-center rounded-full bg-btn font-display font-bold text-white">
              {initials(user?.name)}
            </span>
            <div className="hidden text-[13px] leading-tight sm:block">
              <div className="font-semibold">{user?.name}</div>
              <div className="text-mute">
                {user?.semester ? `Sem ${user.semester}` : "Profile incomplete"}
              </div>
            </div>
          </div>
        </div>
        {tabs && (
          <nav aria-label="Section pages" className="mt-5 overflow-x-auto print:hidden">
            <ul className="flex gap-2">
              {tabs.map((t) => (
                <li key={t.to}>
                  <NavLink
                    to={t.to}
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
                    {t.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <Outlet />
      </div>
    </div>
  );
}
