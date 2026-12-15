import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button, Card, CardHeader, Select } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { api } from "@/lib/api";

export default function StudentProfileSettings() {
  const { t } = useTranslation();
  const { user, setUser } = useAuth();
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const options = useQuery({
    queryKey: ["academic-profile-options"],
    queryFn: async () => {
      const [universities, branches] = await Promise.all([
        api.academics.universities(),
        api.academics.branches(),
      ]);
      return { universities, branches };
    },
  });

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const fields = new FormData(event.currentTarget);
    setSaving(true);
    setSaved(false);
    setError("");
    try {
      const updated = await api.updateOnboarding({
        universityId: String(fields.get("university")),
        branchId: String(fields.get("branch")),
        semester: Number(fields.get("semester")),
        collegeId: user.collegeId,
        language: user.language,
      });
      setUser(updated);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["progress"] }),
        queryClient.invalidateQueries({ queryKey: ["grades", "scale"] }),
        queryClient.invalidateQueries({ queryKey: ["planner", "summary"] }),
      ]);
      setSaved(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : t("dashboard.profileFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="mt-6 space-y-4">
      <CardHeader icon="book" title={t("dashboard.academicProfile")} />
      <p className="text-sm text-mute">{t("dashboard.academicProfileIntro")}</p>
      {options.isPending && (
        <p role="status" className="text-sm text-mute">
          {t("common.loading")}
        </p>
      )}
      {(options.isError ||
        (options.data && (!options.data.universities.length || !options.data.branches.length))) && (
        <p role="alert" className="text-sm text-warn">
          {t("dashboard.academicOptionsUnavailable")}
        </p>
      )}
      {user &&
        options.data &&
        options.data.universities.length > 0 &&
        options.data.branches.length > 0 && (
          <form onSubmit={save} onChange={() => setSaved(false)} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <Select
                name="university"
                label={t("dashboard.university")}
                defaultValue={user.universityId ?? ""}
                required
              >
                <option value="">{t("dashboard.chooseUniversity")}</option>
                {options.data.universities.map((university) => (
                  <option key={university._id} value={university._id}>
                    {university.name}
                  </option>
                ))}
              </Select>
              <Select
                name="branch"
                label={t("auth.branch")}
                defaultValue={user.branchId ?? ""}
                required
              >
                <option value="">{t("auth.chooseBranch")}</option>
                {options.data.branches.map((branch) => (
                  <option key={branch._id} value={branch._id}>
                    {branch.name}
                  </option>
                ))}
              </Select>
              <Select
                name="semester"
                label={t("auth.semester")}
                defaultValue={user.semester ?? ""}
                required
              >
                <option value="">{t("auth.chooseSemester")}</option>
                {Array.from({ length: 10 }, (_, i) => i + 1).map((semester) => (
                  <option key={semester} value={semester}>
                    {t("auth.semesterN", { n: semester })}
                  </option>
                ))}
              </Select>
            </div>
            <Button type="submit" loading={saving}>
              {t("dashboard.saveProfile")}
            </Button>
            {error && (
              <p role="alert" className="text-sm text-warn">
                {error}
              </p>
            )}
            {saved && (
              <p role="status" className="text-sm text-ok">
                {t("dashboard.profileSaved")}
              </p>
            )}
          </form>
        )}
    </Card>
  );
}
