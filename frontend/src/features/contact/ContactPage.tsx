import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { AuthShell, linkClass } from "@/components/brand/AuthShell";
import { Button, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { usePageMeta } from "@/lib/usePageMeta";
import { contactSchema } from "@/shared";

/** F-12 contact form. The hidden `website` field is a honeypot - real users never fill it. */
export default function ContactPage() {
  usePageMeta("Contact - EngiMate", "Questions, college demos or feedback for the EngiMate team.");
  const [form, setForm] = useState({ name: "", email: "", message: "", website: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = contactSchema.safeParse(form);
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setBusy(true);
    setErrors({});
    try {
      await api.contact(parsed.data);
      setSent(true);
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "Could not send your message" });
    } finally {
      setBusy(false);
    }
  }

  if (sent)
    return (
      <AuthShell
        site
        title="Message sent"
        subtitle="Thanks for reaching out. The EngiMate team will reply by email."
        footer={
          <Link className={linkClass} to="/">
            Back to home
          </Link>
        }
      >
        <p className="text-sm text-mute">
          Colleges: tell us your department count and we will set up a demo.
        </p>
      </AuthShell>
    );

  return (
    <AuthShell
      site
      title="Contact us"
      subtitle="Questions, college demos or feedback - we read every message."
      footer={
        <Link className={linkClass} to="/">
          Back to home
        </Link>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <Input
          label="Your name"
          autoComplete="name"
          value={form.name}
          onChange={(e) => set("name")(e.target.value)}
          error={errors.name}
        />
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => set("email")(e.target.value)}
          error={errors.email}
        />
        <div className="space-y-1.5">
          <label htmlFor="contact-message" className="block text-sm font-semibold">
            Message
          </label>
          <textarea
            id="contact-message"
            rows={5}
            value={form.message}
            onChange={(e) => set("message")(e.target.value)}
            aria-invalid={Boolean(errors.message) || undefined}
            className="w-full resize-y rounded-xl border border-line bg-bg2 px-3.5 py-2.5 text-[15px] text-ink outline-none focus:border-pri focus:ring-2 focus:ring-pri/25"
          />
          {errors.message && <p className="text-xs font-medium text-warn">{errors.message}</p>}
        </div>
        <input
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          className="absolute -left-[9999px]"
          value={form.website}
          onChange={(e) => set("website")(e.target.value)}
        />
        {errors.form && (
          <p role="alert" className="text-xs font-medium text-warn">
            {errors.form}
          </p>
        )}
        <Button type="submit" loading={busy} className="w-full">
          Send message
        </Button>
      </form>
    </AuthShell>
  );
}
