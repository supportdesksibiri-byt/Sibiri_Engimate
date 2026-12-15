import { useTranslation } from "react-i18next";
import { Card, IconTile } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";

/** Landing card for portals whose tools are still being built. */
export function PortalWelcome({
  portal,
  planned,
  note = "The tools for this portal are being built.",
}: {
  portal: string;
  planned: string[];
  note?: string;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <Card className="animate-rise space-y-4">
      <div>
        <div className="text-xs font-bold tracking-widest text-ambt uppercase">{portal}</div>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight">
          {t("dashboard.welcome", { name: user?.name })}
        </h1>
        <p className="mt-1.5 text-mute">{note}</p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {planned.map((p) => (
          <li
            key={p}
            className="flex items-center gap-3 rounded-2xl border border-line bg-bg2 px-4 py-3 text-sm font-medium"
          >
            <IconTile name="rocket" size={32} />
            {p} <span className="text-xs font-semibold text-mute">· coming soon</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
