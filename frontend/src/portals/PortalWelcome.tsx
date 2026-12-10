import { useTranslation } from "react-i18next";
import { Card } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";

/** Landing card for portals whose tools are still being built. */
export function PortalWelcome({ portal, planned }: { portal: string; planned: string[] }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <Card className="animate-rise space-y-4">
      <div>
        <div className="text-xs font-bold tracking-widest text-ambt uppercase">{portal}</div>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
          {t("dashboard.welcome", { name: user?.name })}
        </h1>
        <p className="mt-1.5 text-mute">The tools for this portal are being built.</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {planned.map((p) => (
          <li
            key={p}
            className="rounded-2xl border border-line bg-bg2 px-4 py-3 text-sm font-medium"
          >
            {p} <span className="text-xs font-semibold text-mute">· coming soon</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
