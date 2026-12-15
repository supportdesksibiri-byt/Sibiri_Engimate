import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button, Card, CardHeader, Input, Select, Textarea } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { api } from "@/lib/api";
import { profileSchema } from "@/shared";

export function AccountForm() {
  const { user, setUser } = useAuth();
  const [nameError, setNameError] = useState("");
  const [extraError, setExtraError] = useState("");
  const [showExtended, setShowExtended] = useState(() =>
    Boolean(
      user?.profile?.phone ||
        user?.profile?.about ||
        user?.profile?.skills?.length ||
        user?.profile?.links?.github ||
        user?.profile?.links?.linkedin ||
        user?.profile?.links?.portfolio,
    ),
  );
  const save = useMutation({ mutationFn: api.updateProfile, onSuccess: setUser });
  if (!user) return null;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const raw = Object.fromEntries(new FormData(event.currentTarget));
    const payload: Record<string, unknown> = {
      name: raw.name,
      language: raw.language,
    };
    if (showExtended) {
      const phone = String(raw.phone ?? "").trim();
      const about = String(raw.about ?? "").trim();
      const skills = String(raw.skills ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 20);
      const github = String(raw.github ?? "").trim();
      const linkedin = String(raw.linkedin ?? "").trim();
      const portfolio = String(raw.portfolio ?? "").trim();
      if (phone) payload.phone = phone;
      if (about) payload.about = about;
      if (skills.length) payload.skills = skills;
      if (github || linkedin || portfolio) {
        payload.links = {
          ...(github && { github }),
          ...(linkedin && { linkedin }),
          ...(portfolio && { portfolio }),
        };
      }
    }
    const parsed = profileSchema.safeParse(payload);
    if (!parsed.success) {
      const issue = parsed.error.issues[0]!;
      if (issue.path[0] === "name") {
        setNameError(issue.message);
        setExtraError("");
      } else {
        setNameError("");
        setExtraError(issue.message);
      }
      return;
    }
    setNameError("");
    setExtraError("");
    save.mutate(parsed.data);
  }

  return (
    <Card className="mt-6 space-y-4">
      <CardHeader icon="users" tone="brand" title="Your details" />
      <p className="text-sm break-all text-mute">Signed in as {user.email}</p>
      <form onSubmit={submit} onChange={() => save.reset()} noValidate className="space-y-4">
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            name="name"
            label="Full name"
            autoComplete="name"
            maxLength={80}
            defaultValue={user.name}
            error={nameError}
          />
          <Select name="language" label="Language for AI answers" defaultValue={user.language}>
            <option value="en">English</option>
            <option value="bn">বাংলা (Bengali)</option>
            <option value="hi">हिन्दी (Hindi)</option>
          </Select>
        </div>

        <button
          type="button"
          onClick={() => setShowExtended((v) => !v)}
          className="cursor-pointer text-xs font-semibold text-pri hover:underline"
        >
          {showExtended
            ? "Hide phone, bio, skills & links"
            : "+ Configure phone, bio, skills & profile links"}
        </button>

        {showExtended && (
          <div className="space-y-4 rounded-2xl border border-line/80 bg-bg/50 p-4">
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                name="phone"
                label="Phone number"
                type="tel"
                maxLength={24}
                defaultValue={user.profile?.phone ?? ""}
              />
              <Input
                name="skills"
                label="Skills (comma-separated)"
                placeholder="C, Python, CAD"
                defaultValue={user.profile?.skills?.join(", ") ?? ""}
              />
            </div>
            <Textarea
              name="about"
              label="About you"
              rows={2}
              maxLength={500}
              defaultValue={user.profile?.about ?? ""}
            />
            <div className="grid gap-4 md:grid-cols-3">
              <Input
                name="github"
                label="GitHub URL"
                type="url"
                defaultValue={user.profile?.links?.github ?? ""}
              />
              <Input
                name="linkedin"
                label="LinkedIn URL"
                type="url"
                defaultValue={user.profile?.links?.linkedin ?? ""}
              />
              <Input
                name="portfolio"
                label="Portfolio URL"
                type="url"
                defaultValue={user.profile?.links?.portfolio ?? ""}
              />
            </div>
          </div>
        )}

        <Button type="submit" loading={save.isPending}>
          Save details
        </Button>
        {extraError && (
          <p role="alert" className="text-sm text-warn">
            {extraError}
          </p>
        )}
        {save.isError && (
          <p role="alert" className="text-sm text-warn">
            {save.error.message}
          </p>
        )}
        {save.isSuccess && (
          <p role="status" className="text-sm text-ok">
            Your details are saved.
          </p>
        )}
      </form>
    </Card>
  );
}
