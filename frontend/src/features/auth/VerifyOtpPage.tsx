import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthShell, linkClass } from "@/components/brand/AuthShell";
import { Button, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { homeFor } from "@/app/roles";
import { useAuth } from "./AuthProvider";

export default function VerifyOtpPage() {
  const { t } = useTranslation();
  const { setUser } = useAuth();
  const nav = useNavigate();
  const email = (useLocation().state as { email?: string } | null)?.email;
  const [code, setCode] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [approvalPending, setApprovalPending] = useState(false);

  if (!email) return <Navigate to="/register" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      const result = await api.auth.verify({ email: email!, code });
      if ("approvalPending" in result) {
        setApprovalPending(true);
        return;
      }
      const { user } = result;
      setUser(user);
      nav(homeFor(user.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setBusy(false);
    }
  }

  if (approvalPending) {
    return (
      <AuthShell icon="check" title={t("auth.emailVerified")} subtitle={t("auth.approvalPending")}>
        <Link className={linkClass} to="/login">
          {t("nav.login")}
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell icon="mail" title={t("auth.verify")} subtitle={t("auth.codeSent", { email })}>
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label={t("auth.code")}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="······"
          className="text-center font-display text-xl tracking-[0.4em]"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          error={error}
        />
        <Button type="submit" loading={busy} className="w-full bg-brand">
          {t("auth.verify")}
        </Button>
      </form>
    </AuthShell>
  );
}
