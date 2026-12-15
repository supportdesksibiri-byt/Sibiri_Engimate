import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { linkClass } from "@/components/brand/AuthShell";
import { Icon } from "@/components/brand/Icon";
import { Button, cn, Input, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { ApiRequestError } from "@/lib/api-client";
import { usePageMeta } from "@/lib/usePageMeta";
import { OTHER, googleRegisterSchema, registerSchema } from "@/shared";
import { BranchPicker } from "./BranchPicker";
import { CaptchaField, useCaptcha } from "./CaptchaField";
import { StudentAuthLayout } from "./StudentAuthLayout";
import { GoogleSignIn } from "./GoogleSignIn";
import { fieldErrors, focusFirstInvalid } from "./formErrors";

const EMPTY = {
  name: "",
  email: "",
  branch: "",
  branchOther: "",
  semester: "",
  semesterOther: "",
  password: "",
  confirm: "",
  consent: false,
};

export default function RegisterPage() {
  const { t } = useTranslation();
  usePageMeta("Create account - EngiMate", "Create an EngiMate student account.");
  const [params] = useSearchParams();
  const fromGoogle = params.get("via") === "google";
  const profile = useQuery({
    queryKey: ["google-register-profile"],
    queryFn: () => api.auth.googleProfile(),
    enabled: fromGoogle,
    retry: false,
    gcTime: 0,
  });
  if (!fromGoogle) return <RegisterForm key="email" />;
  if (profile.isSuccess) return <RegisterForm key={profile.data.email} google={profile.data} />;

  return (
    <StudentAuthLayout
      title={t("auth.googleFinish")}
      subtitle={t(profile.isPending ? "common.loading" : "auth.googleFailed")}
      footer={
        <Link className={linkClass} to="/register">
          {t("auth.registerWithEmail")}
        </Link>
      }
    >
      {profile.isError && <GoogleSignIn />}
    </StudentAuthLayout>
  );
}

/** A numbered heading that splits the form into small parts. */
function Section({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-2.5 font-display text-sm font-bold text-ink">
      <span
        aria-hidden="true"
        className="flex size-6 items-center justify-center rounded-[30%] bg-brand text-xs font-bold text-white"
      >
        {n}
      </span>
      {title}
    </h2>
  );
}

function RegisterForm({ google }: { google?: { email: string; name: string } }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const captcha = useCaptcha();
  const [form, setForm] = useState(() => ({ ...EMPTY, ...google }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const set = (k: keyof typeof EMPTY, v: string | boolean) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "", form: "" }));
  };
  const mismatch = form.confirm !== "" && form.confirm !== form.password;
  const rules = [
    { ok: form.password.length >= 8, label: t("auth.ruleLength") },
    { ok: /[A-Za-z]/.test(form.password), label: t("auth.ruleLetter") },
    { ok: /\d/.test(form.password), label: t("auth.ruleNumber") },
  ];

  const met = rules.filter((r) => r.ok).length;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const parsed = google
      ? { kind: "google" as const, ...googleRegisterSchema.safeParse(form) }
      : {
          kind: "email" as const,
          ...registerSchema.safeParse({ ...form, captchaToken: captcha.token }),
        };
    const found = parsed.success ? {} : fieldErrors(parsed.error);
    if (!google && (form.confirm !== form.password || !form.confirm))
      found.confirm = t("auth.mismatch");
    if (!parsed.success || found.confirm) {
      setErrors(found);
      focusFirstInvalid(el);
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      if (parsed.kind === "email") {
        await api.auth.register(parsed.data);
        nav("/verify", { state: { email: parsed.data.email } });
      } else {
        await api.auth.googleRegister(parsed.data);
        nav("/student", { replace: true });
      }
    } catch (err) {
      if (!google) captcha.refresh();
      const message = err instanceof Error ? err.message : t("auth.registerFailed");
      const code = err instanceof ApiRequestError ? err.code : "";
      if (google && err instanceof ApiRequestError && err.status === 401) {
        nav("/login?google=failed", { replace: true });
        return;
      }
      setErrors(
        code === "CAPTCHA_INVALID"
          ? { captchaToken: message }
          : code === "CONFLICT" && !google
            ? { email: message }
            : { form: message },
      );
      focusFirstInvalid(el);
    } finally {
      setBusy(false);
    }
  }

  return (
    <StudentAuthLayout
      wide
      icon="rocket"
      badge="Free B.Tech account"
      title={t(google ? "auth.googleFinish" : "auth.createYourAccount")}
      subtitle={t("auth.registerSub")}
      footer={
        <>
          {t("auth.haveAccount")}{" "}
          <Link className={linkClass} to="/login">
            {t("nav.login")}
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div className="space-y-3.5 rounded-2xl border border-line/80 bg-bg/55 p-4">
          <Section n={1} title={t("auth.sectionYou")} />
          <div className="grid items-start gap-3.5 min-[480px]:grid-cols-2">
            <Input
              icon="users"
              label={t("auth.name")}
              autoComplete="name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              error={errors.name}
            />
            <Input
              label={t("auth.email")}
              type="email"
              icon="mail"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              readOnly={Boolean(google)}
              onChange={(e) => set("email", e.target.value)}
              error={errors.email}
            />
          </div>
        </div>

        <div className="space-y-3.5 rounded-2xl border border-line/80 bg-bg/55 p-4">
          <Section n={2} title={t("auth.sectionStudies")} />
          <div className="grid items-start gap-3.5 min-[480px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <div className="space-y-2.5">
              <BranchPicker
                value={form.branch}
                onChange={(branch) => set("branch", branch)}
                error={errors.branch}
              />
              {form.branch === OTHER && (
                <Input
                  label={t("auth.yourBranch")}
                  placeholder={t("auth.yourBranchExample")}
                  maxLength={80}
                  value={form.branchOther}
                  onChange={(e) => set("branchOther", e.target.value)}
                  error={errors.branchOther}
                />
              )}
            </div>
            <div className="space-y-2.5">
              <Select
                label={t("auth.semester")}
                value={form.semester}
                onChange={(e) => set("semester", e.target.value)}
                error={errors.semester}
              >
                <option value="">{t("auth.chooseSemester")}</option>
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {t("auth.semesterN", { n })}
                  </option>
                ))}
                <option value={OTHER}>{t("auth.otherSemester")}</option>
              </Select>
              {form.semester === OTHER && (
                <Input
                  label={t("auth.yourSemester")}
                  placeholder={t("auth.yourSemesterExample")}
                  maxLength={40}
                  value={form.semesterOther}
                  onChange={(e) => set("semesterOther", e.target.value)}
                  error={errors.semesterOther}
                />
              )}
            </div>
          </div>
          <p className="text-xs leading-relaxed text-mute">{t("auth.customAcademicDetails")}</p>
        </div>

        {!google && (
          <div className="space-y-3.5 rounded-2xl border border-line/80 bg-bg/55 p-4">
            <Section n={3} title={t("auth.sectionPassword")} />
            <div className="grid items-start gap-3.5 min-[480px]:grid-cols-2">
              <Input
                icon="lock"
                label={t("auth.password")}
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => set("password", e.target.value)}
                error={errors.password}
              />
              <Input
                icon="lock"
                label={t("auth.confirmPassword")}
                type="password"
                autoComplete="new-password"
                value={form.confirm}
                onChange={(e) => set("confirm", e.target.value)}
                error={mismatch ? t("auth.mismatch") : errors.confirm}
              />
            </div>
            {/* one part of the bar for each rule the password meets */}
            <div aria-hidden="true" className="grid grid-cols-3 gap-1.5">
              {rules.map((r, i) => (
                <span
                  key={r.label}
                  className={cn(
                    "h-1.5 rounded-full transition-colors duration-300",
                    i >= met ? "bg-soft" : met === rules.length ? "bg-ok" : "bg-amb",
                  )}
                />
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium">
              {rules.map((r) => (
                <li
                  key={r.label}
                  className={cn("flex items-center gap-1.5", r.ok ? "text-ok" : "text-mute")}
                >
                  {r.ok ? (
                    <Icon name="check" size={13} strokeWidth={3} />
                  ) : (
                    <span aria-hidden="true" className="mx-1 size-1.5 rounded-full bg-current" />
                  )}
                  {r.label}
                  {r.ok && <span className="sr-only">({t("auth.ruleDone")})</span>}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="rounded-xl border border-line/80 bg-bg2/45 p-3.5">
          <label className="flex items-start gap-2.5 text-sm text-mute">
            <input
              type="checkbox"
              className="mt-1 size-4 shrink-0 accent-btn"
              checked={form.consent}
              onChange={(e) => set("consent", e.target.checked)}
              aria-invalid={Boolean(errors.consent) || undefined}
            />
            <span>
              {t("auth.consent")}{" "}
              <Link className={linkClass} to="/privacy" target="_blank">
                {t("auth.privacyLink")}
              </Link>
            </span>
          </label>
          {errors.consent && (
            <p role="alert" className="mt-1.5 text-xs font-medium text-warn">
              {errors.consent}
            </p>
          )}
        </div>
        {!google && (
          <CaptchaField captcha={captcha} error={captcha.token ? undefined : errors.captchaToken} />
        )}
        {errors.form && (
          <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
            {errors.form}
          </p>
        )}
        <Button type="submit" loading={busy} size="lg" className="w-full bg-brand">
          {t("auth.register")}
          <Icon name="arrow" size={18} />
        </Button>
      </form>
      {!google && <GoogleSignIn showUnavailable below />}
    </StudentAuthLayout>
  );
}
