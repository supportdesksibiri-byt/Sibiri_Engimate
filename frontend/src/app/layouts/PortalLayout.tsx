import { NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Icon } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { Button, cn } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";

const ADMIN_LINKS = [
  { to: "/admin", label: "Home", icon: "home" },
  { to: "/admin/syllabus", label: "Syllabus", icon: "book" },
  { to: "/admin/questions", label: "Questions", icon: "exam" },
  { to: "/admin/users", label: "Users", icon: "users" },
  { to: "/admin/first-year", label: "First-year", icon: "compass" },
  { to: "/admin/community", label: "Community", icon: "chat" },
] as const;

const TEACHER_LINKS = [
  { to: "/teacher", label: "Home", icon: "home" },
  { to: "/teacher/community", label: "Community", icon: "users" },
] as const;

/** Header layout for the college-admin and platform-admin portals. */
export default function PortalLayout({ portal }: { portal: string }) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const links =
    portal === "Platform admin" ? ADMIN_LINKS : portal === "Teacher" ? TEACHER_LINKS : [];
  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="z-20 border-b border-line bg-card sm:sticky sm:top-0">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Logo size="sm" />
            <span className="rounded-full bg-soft px-3 py-1 text-xs font-bold text-pri">
              {portal}
            </span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <select
              aria-label="Language"
              className="rounded-lg border border-line bg-bg2 px-2 py-1.5 text-ink"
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
            <span className="hidden items-center gap-2 sm:flex">
              <span
                aria-hidden="true"
                className="flex size-9 items-center justify-center rounded-full bg-btn font-display text-xs font-bold text-white"
              >
                {user?.name
                  .split(" ")
                  .map((part) => part[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </span>
              <span className="text-mute">{user?.name}</span>
            </span>
            <Button variant="outline" onClick={() => void logout()}>
              {t("nav.logout")}
            </Button>
          </div>
        </div>
        {links.length > 0 && (
          <nav aria-label="Portal pages" className="mx-auto max-w-6xl overflow-x-auto px-4 pb-2.5">
            <ul className="flex gap-1.5">
              {links.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap no-underline",
                        isActive ? "bg-brand text-white" : "text-mute hover:bg-soft",
                      )
                    }
                  >
                    <Icon name={item.icon} size={17} />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
