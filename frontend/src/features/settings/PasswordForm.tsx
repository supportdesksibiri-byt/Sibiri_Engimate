import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button, Card, CardHeader, Input } from "@/components/ui";
import { api } from "@/lib/api";
import { changePasswordSchema } from "@/shared";

type Errors = { currentPassword?: string; password?: string; confirm?: string };

export function PasswordForm() {
  const [errors, setErrors] = useState<Errors>({});
  const change = useMutation({ mutationFn: api.changePassword });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const { confirm, ...input } = Object.fromEntries(new FormData(form)) as Record<string, string>;
    const parsed = changePasswordSchema.safeParse(input);
    const found: Errors = {};
    // the first problem of each field is the one to show
    for (const issue of parsed.error?.issues ?? [])
      found[issue.path[0] as keyof Errors] ??= issue.message;
    if (confirm !== input.password) found.confirm = "The two new passwords do not match";
    setErrors(found);
    if (parsed.success && !found.confirm)
      change.mutate(parsed.data, { onSuccess: () => form.reset() });
  }

  return (
    <Card className="mt-6 space-y-4">
      <CardHeader icon="lock" tone="amber" title="Change password" />
      <p className="text-sm text-mute">Your other devices will be logged out.</p>
      <form onSubmit={submit} onChange={() => change.reset()} noValidate className="space-y-4">
        <div className="grid gap-4 md:grid-cols-3">
          <Input
            name="currentPassword"
            type="password"
            label="Current password"
            autoComplete="current-password"
            error={errors.currentPassword}
          />
          <Input
            name="password"
            type="password"
            label="New password"
            autoComplete="new-password"
            hint="8 or more characters, with a letter and a number"
            error={errors.password}
          />
          <Input
            name="confirm"
            type="password"
            label="New password again"
            autoComplete="new-password"
            error={errors.confirm}
          />
        </div>
        <Button type="submit" loading={change.isPending}>
          Change password
        </Button>
        {change.isError && (
          <p role="alert" className="text-sm text-warn">
            {change.error.message}
          </p>
        )}
        {change.isSuccess && (
          <p role="status" className="text-sm text-ok">
            Your password is changed.
          </p>
        )}
      </form>
    </Card>
  );
}
