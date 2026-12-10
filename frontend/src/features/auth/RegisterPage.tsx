import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { linkClass } from "@/components/brand/AuthShell";
import { Icon } from "@/components/brand/Icon";
import { Button, cn, Input, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { ApiRequestError } from "@/lib/api-client";
import { usePageMeta } from "@/lib/usePageMeta";
import { BRANCH_FAMILIES, BRANCHES, OTHER, registerSchema } from "@/shared";
import { CaptchaField, useCaptcha } from "./CaptchaField";
import { StudentAuthLayout } from "./StudentAuthLayout";
import { fieldErrors, focusFirstInvalid } from "./formErrors";

const FAMILY_NAMES: Record<(typeof BRANCH_FAMILIES)[number], string> = {
  computing: "Computing",
  "electronics-electrical": "Electronics & Electrical",
  mechanical: "Mechanical family",
  "civil-earth": "Civil & Earth",
  "process-life-sciences": "Process & Life Sciences",
};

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
  const nav = useNavigate();
  const captcha = useCaptcha();
  const [form, setForm] = useState(EMPTY);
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

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const el = e.currentTarget;
    const parsed = registerSchema.safeParse({
      ...form,
      captchaToken: captcha.token,
    });
    const found = parsed.success ? {} : fieldErrors(parsed.error);
    if (form.confirm !== form.password || !form.confirm) found.confirm = t("auth.mismatch");
    if (!parsed.success || found.confirm) {
      setErrors(found);
      focusFirstInvalid(el);
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await api.auth.register(parsed.data);
      nav("/verify", { state: { email: parsed.data.email } });
    } catch (err) {
      captcha.refresh();
      const message = err instanceof Error ? err.message : t("auth.registerFailed");
      const code = err instanceof ApiRequestError ? err.code : "";
      setErrors(
        code === "CAPTCHA_INVALID"
          ? { captchaToken: message }
          : code === "CONFLICT"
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
      title={t("auth.createYourAccount")}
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
        <div className="grid items-start gap-4 min-[480px]:grid-cols-2">
          <Input
            label={t("auth.name")}
            autoComplete="name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            error={errors.name}
          />
          <Input
            label={t("auth.email")}
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => set("email", e.target.value)}
            error={errors.email}
          />
        </div>
        <div className="grid items-start gap-4 min-[480px]:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="space-y-2.5">
            <Select
              label={t("auth.branch")}
              value={form.branch}
              onChange={(e) => set("branch", e.target.value)}
              error={errors.branch}
            >
              <option value="">{t("auth.chooseBranch")}</option>
              {BRANCH_FAMILIES.map((family) => (
                <optgroup key={family} label={FAMILY_NAMES[family]}>
                  {BRANCHES.filter((b) => b.family === family).map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.name}
                    </option>
                  ))}
                </optgroup>
              ))}
              <option value={OTHER}>{t("auth.otherBranch")}</option>
            </Select>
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
        <div className="grid items-start gap-4 min-[480px]:grid-cols-2">
          <Input
            label={t("auth.password")}
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => set("password", e.target.value)}
            error={errors.password}
          />
          <Input
            label={t("auth.confirmPassword")}
            type="password"
            autoComplete="new-password"
            value={form.confirm}
            onChange={(e) => set("confirm", e.target.value)}
            error={mismatch ? t("auth.mismatch") : errors.confirm}
          />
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
        <div>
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
            <p role="alert" className="mt-1 text-xs font-medium text-warn">
              {errors.consent}
            </p>
          )}
        </div>
        <CaptchaField captcha={captcha} error={captcha.token ? undefined : errors.captchaToken} />
        {errors.form && (
          <p role="alert" className="rounded-xl bg-warnbg p-3 text-sm font-medium text-warn">
            {errors.form}
          </p>
        )}
        <Button type="submit" loading={busy} size="lg" className="w-full">
          {t("auth.register")}
          <Icon name="arrow" size={18} />
        </Button>
      </form>
    </StudentAuthLayout>
  );
}
