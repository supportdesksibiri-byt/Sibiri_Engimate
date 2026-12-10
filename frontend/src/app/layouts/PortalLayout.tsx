import { Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { Button } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";

/** Header layout for the college-admin and platform-admin portals. */
export default function PortalLayout({ portal }: { portal: string }) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  return (
    <div className="min-h-screen bg-bg text-ink">
      <header className="border-b border-line bg-card">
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
            <span className="hidden text-mute sm:inline">{user?.name}</span>
            <Button variant="outline" onClick={() => void logout()}>
              {t("nav.logout")}
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        <Outlet />
      </main>
    </div>
  );
}
