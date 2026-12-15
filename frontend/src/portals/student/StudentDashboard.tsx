import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { buttonStyles, Card, IconTile } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import {
  AttendancePanel,
  ChecklistPanel,
  DeadlinesPanel,
  ProgressPanel,
  TodayPanel,
} from "@/features/dashboard/cards";
import { Hero } from "@/features/dashboard/Hero";
import { QuickLinks } from "@/features/dashboard/QuickLinks";

const h2 = "font-display text-lg font-semibold";

export default function StudentDashboard() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const firstYear = !user?.semester || user.semester <= 2;
  const needsConfiguration =
    user?.role === "student" &&
    (!user.onboardingDone || !user.universityId || !user.branchId || !user.semester);

  return (
    <>
      <Hero name={user?.name.split(" ")[0] ?? "there"} semester={user?.semester} />
      {needsConfiguration && (
        <Card className="mt-4 flex flex-wrap items-center justify-between gap-4 border-pri/30 bg-soft/45">
          <div className="flex min-w-0 flex-1 items-start gap-3">
            <IconTile name="users" tone="brand" size={44} />
            <div>
              <h2 className={h2}>{t("dashboard.academicProfile")}</h2>
              <p className="mt-1 text-sm text-mute">
                {t("dashboard.academicProfileIntro")} Set your university, branch, semester, phone,
                skills, and profile links.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/student/setup" className={buttonStyles("primary")}>
              Configure full student details
            </Link>
            <Link to="/student/settings" className={buttonStyles("outline")}>
              {t("dashboard.academicProfileCta")}
            </Link>
          </div>
        </Card>
      )}

      <QuickLinks />
      <div className="mt-5 grid animate-rise grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        <TodayPanel />
        <DeadlinesPanel />
        <AttendancePanel />
        <ProgressPanel />
        {firstYear && <ChecklistPanel />}
      </div>
    </>
  );
}
