import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AuthShell, linkClass } from "@/components/brand/AuthShell";
import { Icon } from "@/components/brand/Icon";
import { Button, Input } from "@/components/ui";
import { homeFor } from "@/app/roles";
import { api } from "@/lib/api";
import { ApiRequestError } from "@/lib/api-client";
import { usePageMeta } from "@/lib/usePageMeta";
import { loginSchema } from "@/shared";
import { useAuth } from "./AuthProvider";
import { CaptchaField, useCaptcha } from "./CaptchaField";
import { StudentAuthLayout } from "./StudentAuthLayout";
import { fieldErrors, focusFirstInvalid } from "./formErrors";

/** Used by students (/login) and admins (/admin/login). Roles are always enforced by the API. */
export default function LoginPage({ admin = false }: { admin?: boolean }) {
  const { t } = useTranslation();
  usePageMeta(
    admin ? "Admin log in - EngiMate" : "Log in - EngiMate",
    "Log in to your EngiMate account.",
  );
  const { setUser } = useAuth();
  const nav = useNavigate();
  const loc = useLocation() as { state?: { from?: string } };
  const captcha = useCaptcha();
  const [email, setEmail] = useState("");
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
      nav(loc.state?.from ?? homeFor(user.role), { replace: true });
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
  return (
    <Layout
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
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label={t("auth.email")}
          type="email"
          autoComplete="email"
          placeholder={admin ? undefined : "you@example.com"}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
        />
        <Input
          label={t("auth.password")}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />
        <CaptchaField captcha={captcha} error={captcha.token ? undefined : errors.captchaToken} />
        {errors.form && (
          <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
            {errors.form}
          </p>
        )}
        <Button type="submit" loading={busy} size={admin ? "md" : "lg"} className="w-full">
          {t("auth.login")}
          {!admin && <Icon name="arrow" size={18} />}
        </Button>
      </form>
    </Layout>
  );
}
