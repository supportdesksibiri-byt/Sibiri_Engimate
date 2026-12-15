import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthShell, linkClass } from "@/components/brand/AuthShell";
import { Icon } from "@/components/brand/Icon";
import { Button, Input } from "@/components/ui";
import { homeFor } from "@/app/roles";
import { api } from "@/lib/api";
import { ApiRequestError } from "@/lib/api-client";
import { usePageMeta } from "@/lib/usePageMeta";
import { loginSchema, type Role } from "@/shared";
import { useAuth } from "./AuthProvider";
import { CaptchaField, useCaptcha } from "./CaptchaField";
import { StudentAuthLayout } from "./StudentAuthLayout";
import { GoogleSignIn } from "./GoogleSignIn";
import { fieldErrors, focusFirstInvalid } from "./formErrors";

function postLoginTarget(role: Role, from?: string) {
  const roleHome = homeFor(role);
  if (!from) return roleHome;
  const allowed =
    role === "platformAdmin"
      ? from.startsWith("/admin")
      : role === "teacher"
        ? from.startsWith("/teacher")
        : role === "collegeAdmin"
          ? from.startsWith("/college")
          : from.startsWith("/student");
  return allowed ? from : roleHome;
}

/** Used by students and admins (/login) and the dedicated admin route (/admin/login). Roles are always enforced by the API. */
export default function LoginPage({ admin = false }: { admin?: boolean }) {
  const { t } = useTranslation();
  usePageMeta(
    admin ? "Admin log in - EngiMate" : "Log in - EngiMate",
    "Log in to your EngiMate account.",
  );
  const { setUser } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string; email?: string } };
  const [params] = useSearchParams();
  const google = params.get("google");
  const captcha = useCaptcha();
  const [email, setEmail] = useState(loc.state?.email ?? "");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const parsed = loginSchema.safeParse({
      email,
      password,
      captchaToken: captcha.token,
    });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      focusFirstInvalid(el);
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      const { user } = await api.auth.login(parsed.data);
      setUser(user);
      nav(postLoginTarget(user.role, loc.state?.from), { replace: true });
    } catch (err) {
      if (err instanceof ApiRequestError && err.code === "EMAIL_NOT_VERIFIED") {
        nav("/verify", { state: { email: parsed.data.email } });
        return;
      }
      captcha.refresh();
      const message = err instanceof Error ? err.message : t("auth.loginFailed");
      const code = err instanceof ApiRequestError ? err.code : "";
      setErrors(code === "CAPTCHA_INVALID" ? { captchaToken: message } : { form: message });
      focusFirstInvalid(el);
    } finally {
      setBusy(false);
    }
  }

  const Layout = admin ? AuthShell : StudentAuthLayout;
  const googleErrors = {
    cancelled: "googleCancelled",
    existing: "googleExisting",
    email: "googleEmail",
    failed: "googleFailed",
    unavailable: "googleUnavailable",
    blocked: "googleBlocked",
  } as const;
  const googleError =
    google && Object.hasOwn(googleErrors, google)
      ? googleErrors[google as keyof typeof googleErrors]
      : null;
  return (
    <Layout
      {...(admin ? { icon: "lock" as const } : { icon: "home" as const, badge: "EngiMate Portal" })}
      title={admin ? t("auth.adminLogin") : t("auth.welcomeBack")}
      subtitle={admin ? t("auth.adminLoginSub") : t("auth.loginSub")}
      footer={
        admin ? (
          <Link className={linkClass} to="/login">
            {t("auth.studentLogin")}
          </Link>
        ) : (
          <>
            {t("auth.noAccount")}{" "}
            <Link className={linkClass} to="/register">
              {t("nav.register")}
            </Link>
          </>
        )
      }
    >
      {!admin && (
        <>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-pri/25 bg-soft/75 px-4 py-3 text-sm">
            <p className="min-w-0 flex-1 leading-snug text-ink">{t("auth.registerFirstNotice")}</p>
            <Link to="/register" className={`${linkClass} shrink-0 whitespace-nowrap`}>
              {t("auth.registerFirstCta")}
            </Link>
          </div>
          {googleError && (
            <p role="alert" className="mb-4 rounded-xl bg-warnbg p-3 text-sm text-warn">
              {t(`auth.${googleError}`)}
            </p>
          )}
        </>
      )}
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label={t("auth.email")}
          type="email"
          icon="mail"
          autoComplete="email"
          placeholder={admin ? undefined : "you@example.com"}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <Input
          label={t("auth.password")}
          type="password"
          icon="lock"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <div className="text-right text-sm">
          <Link
            className={linkClass}
            to={admin ? "/admin/forgot-password" : "/forgot-password"}
            state={{ email }}
          >
            {t("auth.forgot")}
          </Link>
        </div>
        <CaptchaField captcha={captcha} error={captcha.token ? undefined : errors.captchaToken} />
        {errors.form && (
          <div role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
            <p>{errors.form}</p>
            {!admin && (
              <p className="mt-1 text-xs text-ink">
                {t("auth.registerFirstNotice")}{" "}
                <Link className={linkClass} to="/register">
                  {t("auth.registerFirstCta")}
                </Link>
              </p>
            )}
          </div>
        )}
        <Button type="submit" loading={busy} size={admin ? "md" : "lg"} className="w-full bg-brand">
          {t("auth.login")}
          {!admin && <Icon name="arrow" size={18} />}
        </Button>
      </form>
      {!admin && <GoogleSignIn showUnavailable below />}
    </Layout>
  );
}
