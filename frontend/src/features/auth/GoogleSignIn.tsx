import { useId, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { linkClass } from "@/components/brand/AuthShell";
import { Button } from "@/components/ui";
import { api } from "@/lib/api";

export function GoogleSignIn({
  showUnavailable = false,
  below = false,
}: {
  showUnavailable?: boolean;
  /** Put the button under the form's main button: "or" line first, then Google. */
  below?: boolean;
}) {
  const { t } = useTranslation();
  const consentId = useId();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const { data, isPending } = useQuery({
    queryKey: ["google-auth-status"],
    queryFn: () => api.auth.googleStatus(),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const enabled = data?.enabled === true;
  if (!enabled && !showUnavailable) return null;

  async function continueWithGoogle() {
    setBusy(true);
    setFailed(false);
    try {
      const { url } = await api.auth.googleStart();
      window.location.assign(url);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  }

  return (
    <div className={below ? "mt-6 space-y-4" : "mb-5 space-y-4"}>
      {below && (
        <div className="flex items-center gap-3 text-xs text-mute before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
          {t("auth.orGoogle")}
        </div>
      )}
      <Button
        variant="outline"
        loading={busy}
        disabled={!enabled}
        aria-describedby={enabled || !isPending ? consentId : undefined}
        onClick={() => void continueWithGoogle()}
        className="min-h-11 w-full gap-3 rounded-xl bg-bg/60 text-sm hover:border-pri/40 hover:bg-soft/40"
      >
        <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true" className="shrink-0">
          <path
            fill="#4285F4"
            d="M43.61 24.46c0-1.36-.12-2.65-.34-3.91H24v7.4h11a9.4 9.4 0 0 1-4.08 6.16v5.13h6.6c3.86-3.55 6.09-8.78 6.09-14.78Z"
          />
          <path
            fill="#34A853"
            d="M24 44c5.51 0 10.13-1.83 13.51-4.96l-6.6-5.13c-1.83 1.23-4.17 1.97-6.91 1.97-5.33 0-9.86-3.6-11.48-8.45H5.71v5.29A20 20 0 0 0 24 44Z"
          />
          <path
            fill="#FBBC05"
            d="M12.52 27.43a12 12 0 0 1 0-7.65v-5.29H5.71a20 20 0 0 0 0 18.23l6.81-5.29Z"
          />
          <path
            fill="#EA4335"
            d="M24 12.12c3 0 5.69 1.03 7.81 3.05l5.85-5.85A19.2 19.2 0 0 0 24 4 20 20 0 0 0 5.71 14.49l6.81 5.29c1.62-4.85 6.15-7.66 11.48-7.66Z"
          />
        </svg>
        {t("auth.googleContinue")}
      </Button>
      {(enabled || !isPending) && (
        <p id={consentId} className="-mt-2 text-center text-xs leading-relaxed text-mute">
          {enabled ? (
            <Trans
              i18nKey="auth.googleConsent"
              components={{
                policy: (
                  <Link to="/privacy" target="_blank" rel="noreferrer" className={linkClass} />
                ),
              }}
            />
          ) : (
            t("auth.googleUnavailable")
          )}
        </p>
      )}
      {failed && (
        <p role="alert" className="text-xs text-warn">
          {t("auth.googleFailed")}
        </p>
      )}
      {enabled && !below && (
        <div className="flex items-center gap-3 text-xs text-mute before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
          {t("auth.orEmail")}
        </div>
      )}
    </div>
  );
}
