import { useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import { Icon } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { cn } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { STUDENT_NAV } from "./nav";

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
      <nav aria-label="Student navigation" className="flex flex-col gap-1.5">
        {STUDENT_NAV.map((n) => (
          <NavLink
            key={n.to}
            to={n.to}
            end={n.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-xl px-3 py-[11px] text-[15px] no-underline transition-colors hover:bg-soft",
                isActive ? "bg-soft font-bold text-pri" : "font-medium text-mute",
              )
            }
          >
            <Icon name={n.icon} />
            {n.label}
          </NavLink>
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

  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const date = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  const first = user?.name.split(" ")[0] ?? "there";

  return (
    <div className="flex min-h-screen bg-bg text-ink">
      <aside className="sticky top-0 hidden h-screen w-[260px] shrink-0 border-r border-line bg-card lg:block">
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
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
            className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-card lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <div className="min-w-[200px] flex-1">
            <div className="text-sm text-mute">
              {date}
              {user?.semester ? ` · Semester ${user.semester}` : ""}
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-[30px]">
              {greeting}, {first}
            </h1>
          </div>
          <label className="hidden h-11 flex-[0_1_300px] items-center gap-2.5 rounded-xl border border-line bg-card px-3.5 md:flex">
            <Icon name="search" size={18} className="text-mute" />
            <span className="sr-only">Search</span>
            <input
              type="search"
              placeholder="Search notes, PYQs, topics..."
              className="w-full border-0 bg-transparent text-sm text-ink outline-none placeholder:text-mute"
            />
          </label>
          <ThemeToggle />
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex size-11 cursor-pointer items-center justify-center rounded-xl border border-line bg-card"
          >
            <Icon name="bell" />
          </button>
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
        <Outlet />
      </div>
    </div>
  );
}
