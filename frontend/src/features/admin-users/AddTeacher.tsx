import { useState, type FormEvent } from "react";
import { Button, Card, Input, CardHeader } from "@/components/ui";
import { Failed, link, useChange } from "@/features/admin-syllabus/parts";
import { accountSchema } from "@/shared";
import { adminUsersApi } from "./api";

const EMPTY = { name: "", email: "", password: "", department: "", institution: "" };

/** Public sign-up is for students, so the admin makes teacher accounts here. */
export function AddTeacher() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [made, setMade] = useState("");
  const change = useChange();

  const field = (key: keyof typeof EMPTY) => ({
    value: form[key],
    error: errors[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setForm((f) => ({ ...f, [key]: e.target.value }));
      setErrors((all) => ({ ...all, [key]: "" }));
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const account = accountSchema.safeParse(form);
    if (!account.success) {
      const first: Record<string, string> = {};
      // A field can break several rules; show the first one.
      for (const issue of account.error.issues) first[String(issue.path[0])] ??= issue.message;
      setErrors(first);
      return;
    }
    const department = form.department.trim();
    const institution = form.institution.trim();
    change.mutate(async () => {
      await adminUsersApi.addTeacher({
        ...account.data,
        ...(department && { department }),
        ...(institution && { institution }),
      });
      setMade(account.data.email);
      setForm(EMPTY);
      setOpen(false);
    });
  };

  if (!open)
    return (
      <div>
        <Button
          onClick={() => {
            setOpen(true);
            setMade("");
          }}
        >
          Add teacher
        </Button>
        {made && (
          <p role="status" className="mt-2 text-sm font-medium text-ok">
            Account created for {made}. Give the teacher this email and the password you typed.
          </p>
        )}
      </div>
    );

  return (
    <Card>
      <CardHeader icon="plus" tone="brand" title="New teacher account" />
      <form onSubmit={submit} noValidate autoComplete="off" className="mt-3 space-y-3">
        <Input label="Teacher's name" maxLength={80} {...field("name")} />
        <Input label="Email" type="email" maxLength={254} {...field("email")} />
        <Input
          label="First password"
          type="password"
          autoComplete="new-password"
          maxLength={128}
          hint="At least 8 characters, with a letter and a number."
          {...field("password")}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Input label="Department (optional)" maxLength={80} {...field("department")} />
          <Input label="College (optional)" maxLength={120} {...field("institution")} />
        </div>
        <div className="flex items-center gap-4">
          <Button type="submit" loading={change.isPending}>
            Create account
          </Button>
          <button type="button" className={link} onClick={() => setOpen(false)}>
            Cancel
          </button>
        </div>
        <Failed error={change.error} />
      </form>
    </Card>
  );
}
