import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Icon, type IconName } from "@/components/brand/Icon";
import { buttonStyles, Card, CardHeader, cn, IconTile } from "@/components/ui";
import { useAuth } from "@/features/auth/AuthProvider";
import { usePageMeta } from "@/lib/usePageMeta";
import { STUDENT_NAV } from "@/portals/student/nav";
import { adminOverviewApi, type AdminOverview } from "./api";
import { toAdminWorkspacePath } from "./nav";

type ToolTile = {
  title: string;
  icon: IconName;
  text: string;
  to: string;
  action: string;
  metric?: (d: AdminOverview) => { label: string; tone?: "soft" | "amber" | "warn" };
};

const TOOLS: ToolTile[] = [
  {
    title: "Syllabus",
    icon: "book",
    text: "Add universities, regulations, subjects, units and topics students see.",
    to: "/admin/syllabus",
    action: "Manage syllabus",
    metric: (d) => ({ label: `${d.content.subjects} subjects`, tone: "soft" }),
  },
  {
    title: "Question papers",
    icon: "exam",
    text: "Type in previous year questions and organize exam papers by subject.",
    to: "/admin/questions",
    action: "Manage questions",
    metric: (d) => ({ label: `${d.content.questions} PYQs`, tone: "soft" }),
  },
  {
    title: "Users & approvals",
    icon: "users",
    text: "Approve faculty accounts, create teachers, and moderate blocked users.",
    to: "/admin/users",
    action: "Manage users",
    metric: (d) =>
      d.users.pendingApprovals > 0
        ? { label: `${d.users.pendingApprovals} pending`, tone: "amber" }
        : { label: `${d.users.total} accounts`, tone: "soft" },
  },
  {
    title: "First-year content",
    icon: "compass",
    text: "Publish survival guides, update the glossary and manage the checklist.",
    to: "/admin/first-year",
    action: "Manage first-year content",
    metric: (d) => ({
      label: `${d.content.publishedGuides}/${d.content.guides} guides`,
      tone: "soft",
    }),
  },
  {
    title: "Community",
    icon: "chat",
    text: "Inspect posts reported by students and keep discussions constructive.",
    to: "/admin/community",
    action: "Check reports",
    metric: (d) =>
      d.community.totalReports > 0
        ? { label: `${d.community.totalReports} reported`, tone: "warn" }
        : { label: "Queue clear", tone: "soft" },
  },
  {
    title: "Content packs",
    icon: "briefcase",
    text: "Preview: import a complete branch syllabus and papers in one bundle.",
    to: "/admin/packs",
    action: "See preview",
    metric: () => ({ label: "Preview", tone: "soft" }),
  },
  {
    title: "Landing & SEO",
    icon: "rocket",
    text: "Edit hero media, video walkthrough, free demo, subscriptions and SEO tags.",
    to: "/admin/site",
    action: "Edit landing & SEO",
    metric: () => ({ label: "Live CMS", tone: "soft" }),
  },
];

const ACTION_LABELS: Record<string, string> = {
  "auth.login": "Signed in to portal",
  "user.approve": "Approved faculty account",
  "user.reject": "Rejected account request",
  "user.block": "Suspended user account",
  "user.unblock": "Unsuspended user account",
  "user.suspend": "Suspended user account",
  "user.unsuspend": "Unsuspended user account",
  "user.archive": "Archived user account",
  "user.restore": "Restored archived account",
  "user.export": "Exported user directory",
  "user.create_teacher": "Created teacher account",
  "site.update": "Updated landing & SEO",
  "site.reset": "Reset landing & SEO defaults",
  "community.remove": "Removed reported post",
  "community.keep": "Cleared post reports",
};

const BADGE_STYLES = {
  soft: "bg-soft text-pri",
  amber: "bg-amb text-onamb",
  warn: "bg-warnbg text-warn",
} as const;

export default function PlatformAdminDashboard() {
  usePageMeta("Admin Console - EngiMate", "Manage curriculum, users and community safety.");
  const { user } = useAuth();
  const overview = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: adminOverviewApi.get,
    staleTime: 30_000,
  });

  const data = overview.data;
  const firstName = user?.name.split(" ")[0] ?? "Admin";
  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  const kpis = [
    {
      label: "Total accounts",
      value: data ? String(data.users.total) : "—",
      sub: data
        ? `${data.users.students} students · ${data.users.teachers} teachers`
        : "Loading account metrics…",
      icon: "users" as const,
      tone: "soft" as const,
      to: "/admin/users",
    },
    {
      label: "Pending approvals",
      value: data ? String(data.users.pendingApprovals) : "—",
      sub:
        data && data.users.pendingApprovals > 0
          ? "Faculty accounts waiting for review"
          : "No accounts waiting",
      icon: "check" as const,
      tone: data && data.users.pendingApprovals > 0 ? ("amber" as const) : ("soft" as const),
      to: "/admin/users",
    },
    {
      label: "Curriculum & PYQs",
      value: data ? String(data.content.subjects + data.content.questions) : "—",
      sub: data
        ? `${data.content.subjects} subjects · ${data.content.questions} exam questions`
        : "Loading syllabus metrics…",
      icon: "book" as const,
      tone: "brand" as const,
      to: "/admin/syllabus",
    },
    {
      label: "Community reports",
      value: data ? String(data.community.totalReports) : "—",
      sub:
        data && data.community.totalReports > 0
          ? `${data.community.reportedQuestions} questions · ${data.community.reportedAnswers} answers`
          : "All community posts look clean",
      icon: "chat" as const,
      tone: data && data.community.totalReports > 0 ? ("amber" as const) : ("soft" as const),
      to: "/admin/community",
    },
  ];

  return (
    <div className="space-y-6">
      <section className="relative animate-rise overflow-hidden rounded-[28px] bg-brand px-6 py-7 text-white shadow-glow sm:px-8 sm:py-9">
        <div
          aria-hidden="true"
          className="absolute -top-24 -right-16 size-80 rounded-full bg-white/8"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-[#ffb300]/15"
        />
        <div className="relative flex items-center justify-between gap-8">
          <div className="min-w-0 flex-1">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
              <span className="size-1.5 rounded-full bg-[#ffc94d]" />
              {today} · Platform Admin Console
            </span>
            <h1 className="mt-3 font-display text-[26px] leading-tight font-extrabold tracking-tight sm:text-4xl">
              Welcome back, <span className="text-[#ffc94d]">{firstName}</span>
            </h1>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-white/85">
              Oversee the EngiMate curriculum, previous-year question banks, faculty approvals, and
              community safety from one unified workspace.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link
                to="/admin/users"
                className="inline-flex items-center gap-2 rounded-xl bg-sun px-4 py-2.5 text-sm font-bold text-onamb no-underline transition hover:-translate-y-0.5 hover:brightness-105"
              >
                Review users
                <Icon name="arrow" size={16} strokeWidth={2.4} />
              </Link>
              <Link
                to="/admin/syllabus"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white no-underline backdrop-blur transition hover:bg-white/20"
              >
                Manage syllabus
              </Link>
            </div>
          </div>

          <div aria-hidden="true" className="relative hidden size-48 shrink-0 xl:block">
            <div className="absolute inset-2 rounded-full border border-dashed border-white/30" />
            <div className="absolute inset-9 rounded-full border border-white/20 bg-white/10 backdrop-blur-sm" />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-display text-3xl font-extrabold text-[#ffc94d]">
                {data ? data.content.universities : "—"}
              </span>
              <span className="mt-0.5 text-[11px] font-bold tracking-wider text-white/80 uppercase">
                Universities
              </span>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Platform metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <Link key={kpi.label} to={kpi.to} className="group block no-underline">
            <Card
              lift
              className="flex h-full items-start justify-between gap-4 p-5 transition group-hover:border-pri/40"
            >
              <div className="min-w-0">
                <div className="text-xs font-bold tracking-wider text-mute uppercase">
                  {kpi.label}
                </div>
                <div className="mt-2 font-display text-3xl font-extrabold tracking-tight text-ink tabular-nums">
                  {kpi.value}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-mute">{kpi.sub}</p>
              </div>
              <IconTile name={kpi.icon} tone={kpi.tone} size={44} />
            </Card>
          </Link>
        ))}
      </section>

      <section aria-label="Management modules" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold tracking-tight">Management tools</h2>
          <span className="text-xs font-medium text-mute">
            Select a module from the side panel or below
          </span>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {TOOLS.map((tool) => {
            const badge = data && tool.metric ? tool.metric(data) : null;
            return (
              <Card key={tool.to} lift className="flex flex-col items-start gap-3.5">
                <div className="flex w-full items-start justify-between gap-3">
                  <IconTile name={tool.icon} size={48} />
                  {badge && (
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-1 text-xs font-bold",
                        BADGE_STYLES[badge.tone ?? "soft"],
                      )}
                    >
                      {badge.label}
                    </span>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="font-display text-lg font-bold">{tool.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-mute">{tool.text}</p>
                </div>
                <Link to={tool.to} className={buttonStyles()}>
                  {tool.action}
                </Link>
              </Card>
            );
          })}
        </div>
      </section>

      <section aria-label="Student features access" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold tracking-tight">
            Student features &amp; tools
          </h2>
          <span className="text-xs font-medium text-mute">
            Full student experience available directly inside Admin
          </span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {STUDENT_NAV.map((item) => (
            <Link
              key={item.to}
              to={toAdminWorkspacePath(item.to)}
              className="group flex items-center gap-3 rounded-2xl border border-line bg-card p-3.5 no-underline transition hover:-translate-y-0.5 hover:border-pri/40 hover:shadow-[0_10px_24px_var(--glow)]"
            >
              <IconTile name={item.icon} size={40} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-display text-sm font-bold text-ink group-hover:text-pri">
                  {item.to === "/student" ? "Student home" : item.label}
                </div>
                <div className="truncate text-xs text-mute">{item.hint}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-4">
          <CardHeader icon="compass" tone="amber" title="Content & moderation pulse" />
          {overview.isError ? (
            <p className="text-sm text-mute">
              Overview metrics are currently unavailable. Individual admin pages remain ready.
            </p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              <li className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-mute">First-year glossary & checklist</span>
                <span className="font-semibold text-ink">
                  {data ? `${data.content.glossary} terms · ${data.content.checklist} items` : "—"}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-mute">Active syllabus regulations</span>
                <span className="font-semibold text-ink">
                  {data ? `${data.content.regulations} regulations` : "—"}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-mute">Community discussions</span>
                <span className="font-semibold text-ink">
                  {data ? `${data.community.questions} questions` : "—"}
                </span>
              </li>
              <li className="flex items-center justify-between gap-3 py-2.5">
                <span className="text-mute">Blocked accounts</span>
                <span className="font-semibold text-ink">
                  {data ? `${data.users.blocked} blocked` : "—"}
                </span>
              </li>
            </ul>
          )}
        </Card>

        <Card className="space-y-4">
          <CardHeader icon="chart" tone="soft" title="Recent admin activity" />
          {!data ? (
            <p className="text-sm text-mute">
              {overview.isError ? "Could not load audit trail." : "Loading recent activity…"}
            </p>
          ) : data.recentActivity.length === 0 ? (
            <p className="text-sm text-mute">No recent administrative events recorded yet.</p>
          ) : (
            <ul className="divide-y divide-line text-sm">
              {data.recentActivity.map((item) => (
                <li key={item._id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-ink">
                      {ACTION_LABELS[item.action] ?? item.action}
                    </div>
                    <div className="truncate text-xs text-mute">
                      By {item.actorName}
                      {item.targetType ? ` · ${item.targetType}` : ""}
                    </div>
                  </div>
                  <time className="shrink-0 text-xs text-mute" dateTime={item.at}>
                    {new Date(item.at).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                    })}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
