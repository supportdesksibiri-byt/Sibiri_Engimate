import { useState, type FormEvent } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthShell, linkClass } from "@/components/brand/AuthShell";
import { Button, cn, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { ApiRequestError } from "@/lib/api-client";
import { usePageMeta } from "@/lib/usePageMeta";
import { forgotSchema, resetPasswordSchema, verifyResetSchema } from "@/shared";
import { fieldErrors, focusFirstInvalid } from "./formErrors";

type Step =
  | { kind: "email" }
  | { kind: "code"; requestedHere: boolean }
  | { kind: "done" }
  | { kind: "password"; resetToken: string };

export default function ForgotPasswordPage({ admin = false }: { admin?: boolean }) {
  const { t } = useTranslation();
  const location = useLocation();
  const [params] = useSearchParams();
  const state = location.state as { email?: string; admin?: boolean } | null;
  const loginPath = admin || state?.admin ? "/admin/login" : "/login";
  usePageMeta(`${t("auth.forgotTitle")} - EngiMate`, t("auth.forgotIntro"));
  const [step, setStep] = useState<Step>(() =>
    params.get("step") === "code" ? { kind: "code", requestedHere: false } : { kind: "email" },
  );
  const [email, setEmail] = useState(state?.email ?? "");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);

  function clearFieldError(field: "email" | "code" | "password" | "confirm") {
    setErrors((previous) => ({
      ...previous,
      [field]: "",
      ...(field === "password" && { confirm: "" }),
      form: "",
    }));
  }

  function changeStep(next: Step) {
    setErrors({});
    setResent(false);
    setStep(next);
    setCode("");
    setPassword("");
    setConfirm("");
  }

  async function sendCode(address: string, resend = false) {
    setBusy(true);
    setErrors({});
    setResent(false);
    try {
      await api.auth.forgot({ email: address });
      setEmail(address);
      if (resend) setResent(true);
      else changeStep({ kind: "code", requestedHere: true });
    } catch (error) {
      setErrors({ form: error instanceof Error ? error.message : t("auth.resetFailed") });
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (busy || step.kind === "done") return;
    const input =
      step.kind === "email"
        ? { kind: "email" as const, ...forgotSchema.safeParse({ email }) }
        : step.kind === "code"
          ? { kind: "code" as const, ...verifyResetSchema.safeParse({ email, code }) }
          : {
              kind: "password" as const,
              ...resetPasswordSchema.safeParse({ resetToken: step.resetToken, password }),
            };
    const found = input.success ? {} : fieldErrors(input.error);
    if (step.kind === "password") {
      if (!confirm) found.confirm = t("auth.confirmPasswordRequired");
      else if (confirm !== password) found.confirm = t("auth.mismatch");
    }
    if (!input.success || found.confirm) {
      setErrors(found);
      focusFirstInvalid(form);
      return;
    }
    if (input.kind === "email") {
      await sendCode(input.data.email);
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      if (input.kind === "code") {
        const result = await api.auth.verifyReset(input.data);
        const grant = resetPasswordSchema.shape.resetToken.safeParse(result.resetToken);
        setEmail(input.data.email);
        if (!grant.success) {
          changeStep({ kind: "email" });
          setErrors({ form: t("auth.resetExpired") });
          focusFirstInvalid(form);
          return;
        }
        changeStep({ kind: "password", resetToken: grant.data });
      } else {
        await api.auth.reset(input.data);
        changeStep({ kind: "done" });
      }
    } catch (error) {
      if (step.kind === "password" && error instanceof ApiRequestError && error.status === 401) {
        changeStep({ kind: "email" });
        setErrors({ form: t("auth.resetExpired") });
        focusFirstInvalid(form);
      } else {
        const key =
          step.kind === "code" && error instanceof ApiRequestError && error.status === 400
            ? "code"
            : "form";
        setErrors({ [key]: error instanceof Error ? error.message : t("auth.resetFailed") });
        focusFirstInvalid(form);
      }
    } finally {
      setBusy(false);
    }
  }

  const loginLink = (
    <Link to={loginPath} state={{ email }} className={linkClass}>
      {t("auth.backLogin")}
    </Link>
  );
  if (step.kind === "done") {
    return (
      <AuthShell icon="check" title={t("auth.resetDone")} subtitle={t("auth.resetDoneSub")}>
        {loginLink}
      </AuthShell>
    );
  }

  const copy = {
    email: ["forgotTitle", "forgotIntro", "sendResetCode"],
    code: [
      "verifyResetTitle",
      step.kind === "code" && step.requestedHere ? "resetCodeSent" : "resetCodeFromEmail",
      "verifyResetCode",
    ],
    password: ["setNewPassword", "resetPasswordRules", "saveNewPassword"],
  } as const;
  const [title, subtitle, button] = copy[step.kind];
  return (
    <AuthShell
      icon={step.kind === "email" ? "mail" : "lock"}
      title={t(`auth.${title}`)}
      subtitle={t(`auth.${subtitle}`, { email })}
      footer={loginLink}
    >
      {/* how far through the three steps */}
      <div aria-hidden="true" className="grid grid-cols-3 gap-1.5">
        {Object.keys(copy).map((kind, i) => (
          <span
            key={kind}
            className={cn(
              "h-1.5 rounded-full",
              i <= Object.keys(copy).indexOf(step.kind) ? "bg-brand" : "bg-soft",
            )}
          />
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {(step.kind === "email" || (step.kind === "code" && !step.requestedHere)) && (
          <Input
            label={t("auth.email")}
            type="email"
            icon="mail"
            autoComplete="email"
            value={email}
            error={errors.email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearFieldError("email");
            }}
          />
        )}
        {step.kind === "code" && (
          <Input
            label={t("auth.code")}
            autoFocus={step.requestedHere}
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            error={errors.code}
            onChange={(event) => {
              setCode(event.target.value);
              clearFieldError("code");
            }}
          />
        )}
        {step.kind === "password" && (
          <>
            <Input
              label={t("auth.newPassword")}
              autoFocus
              type="password"
              autoComplete="new-password"
              value={password}
              error={errors.password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
              }}
            />
            <Input
              label={t("auth.confirmPassword")}
              type="password"
              autoComplete="new-password"
              value={confirm}
              error={errors.confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                clearFieldError("confirm");
              }}
            />
          </>
        )}
        {errors.form && (
          <p
            role="alert"
            aria-invalid="true"
            tabIndex={-1}
            className="rounded-xl bg-warnbg p-3 text-sm text-warn"
          >
            {errors.form}
          </p>
        )}
        {resent && (
          <p role="status" className="text-sm text-mute">
            {t("auth.resetCodeResent")}
          </p>
        )}
        <Button type="submit" loading={busy} className="w-full bg-brand">
          {t(`auth.${button}`)}
        </Button>
        {step.kind === "code" && (
          <div className="flex flex-wrap justify-between gap-2 text-sm">
            {step.requestedHere && (
              <button
                type="button"
                disabled={busy}
                className={linkClass}
                onClick={() => void sendCode(email, true)}
              >
                {t("auth.resendResetCode")}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              className={linkClass}
              onClick={() => changeStep({ kind: "email" })}
            >
              {t(step.requestedHere ? "auth.changeResetEmail" : "auth.requestNewResetCode")}
            </button>
          </div>
        )}
      </form>
    </AuthShell>
  );
}
