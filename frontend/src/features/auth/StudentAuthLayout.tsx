import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import labStudent from "@/assets/engineering-student-lab.jpg";
import { Icon, type IconName } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { cn, IconTile } from "@/components/ui";

const CHIPS = [
  { icon: "chat", key: "chipDoubts" },
  { icon: "exam", key: "chipExams" },
  { icon: "cal", key: "chipPlanner" },
] as const;

export function StudentAuthLayout({
  title,
  subtitle,
  badge,
  icon = "rocket",
  wide = false,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  badge?: string;
  icon?: IconName;
  wide?: boolean;
  children: ReactNode;
  footer: ReactNode;
}) {
  const { t, i18n } = useTranslation();

  return (
    <div className="min-h-dvh bg-bg bg-[radial-gradient(60rem_36rem_at_85%_0%,var(--glow),transparent)] text-ink">
      <div className="mx-auto grid min-h-dvh max-w-[1520px] grid-rows-[auto_auto_1fr] gap-y-4 px-4 py-4 sm:px-6 lg:grid-cols-[minmax(0,0.96fr)_minmax(0,1.04fr)] lg:grid-rows-[auto_1fr] lg:gap-x-8 lg:gap-y-0 lg:p-6">
        <header className="flex items-center justify-between gap-3 lg:col-start-2 lg:row-start-1 lg:px-2">
          <Logo size="sm" className="lg:hidden" />
          <Link
            to="/"
            className="hidden items-center gap-2 rounded-xl border border-line bg-card/85 px-3 py-1.5 text-sm font-medium text-mute no-underline transition hover:border-pri/40 hover:text-pri lg:inline-flex"
          >
            <Icon name="arrow" size={16} className="rotate-180" />
            {t("auth.backHome")}
          </Link>
          <div className="flex items-center gap-2.5">
            <div
              role="group"
              aria-label="Language"
              className="flex items-center rounded-xl border border-line bg-card p-0.5 text-xs font-semibold"
            >
              {(
                [
                  { code: "en", label: "EN" },
                  { code: "bn", label: "বাং" },
                  { code: "hi", label: "हिं" },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.code}
                  type="button"
                  aria-pressed={i18n.language === lang.code}
                  onClick={() => {
                    localStorage.setItem("em_lang", lang.code);
                    void i18n.changeLanguage(lang.code);
                  }}
                  className={cn(
                    "cursor-pointer rounded-lg px-2 py-1 transition",
                    i18n.language === lang.code
                      ? "bg-soft text-pri"
                      : "text-mute hover:text-ink",
                  )}
                >
                  {lang.label}
                </button>
              ))}
            </div>
            <ThemeToggle />
          </div>
        </header>

        <aside className="relative isolate flex min-h-48 items-end overflow-hidden rounded-[24px] border border-white/10 bg-[#1b092e] text-white shadow-glow-lg sm:min-h-60 lg:sticky lg:top-6 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:h-[calc(100dvh-3rem)] lg:min-h-[34rem] lg:self-start lg:rounded-[30px]">
          <img
            src={labStudent}
            alt=""
            width={1086}
            height={1448}
            fetchPriority="high"
            className="absolute inset-0 -z-20 size-full object-cover object-[center_20%] lg:object-[50%_20%]"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(95deg,#1b092ef2_8%,#1b092eba_48%,#4a148c44_100%)] lg:bg-[linear-gradient(180deg,#1b092e99_0%,#1b092e2e_36%,#1b092ee6_76%,#1b092ef7_100%)]" />

          <div className="absolute inset-x-7 top-7 hidden items-center justify-between gap-3 lg:flex xl:inset-x-10">
            <Logo size="sm" onDark />
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-[#ffc94d] backdrop-blur-md">
              30+ B.Tech Branches
            </span>
          </div>

          <div className="w-full px-5 pt-10 pb-5 sm:px-8 sm:pb-7 lg:px-8 lg:pb-9 xl:px-10 xl:pb-10">
            <span
              aria-hidden="true"
              className="mb-3 block h-1 w-10 rounded-full bg-sun lg:mb-4"
            />
            <p className="font-display text-[clamp(1.4rem,4vw,2rem)] leading-[1.1] font-extrabold tracking-tight lg:text-[clamp(2.2rem,3.3vw,3.6rem)] lg:tracking-[-0.04em]">
              {t("auth.labHeadline")}{" "}
              <span className="block text-[#ffc94d]">{t("auth.careerHeadline")}</span>
            </p>
            <p className="mt-3 hidden max-w-md text-[15px] leading-relaxed text-[#efe6f7] lg:block">
              {t("auth.studentTools")}
            </p>
            <ul className="mt-5 hidden flex-wrap gap-2 lg:flex">
              {CHIPS.map((chip) => (
                <li
                  key={chip.key}
                  className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md"
                >
                  <Icon name={chip.icon} size={15} className="text-[#ffc94d]" />
                  {t(`auth.${chip.key}`)}
                </li>
              ))}
            </ul>
            <div className="mt-6 hidden items-center gap-3 border-t border-white/15 pt-4 text-xs font-medium text-white/75 lg:flex">
              <span>Syllabus-mapped notes</span>
              <span aria-hidden="true">·</span>
              <span>Previous-year papers</span>
              <span aria-hidden="true">·</span>
              <span>Offline desktop AI</span>
            </div>
          </div>
        </aside>

        <main className="grid min-w-0 items-start justify-items-center py-2 sm:py-4 lg:col-start-2 lg:row-start-2 lg:place-items-center lg:px-4 lg:py-6">
          <div
            className={cn(
              "w-full animate-pop rounded-[28px] border border-line bg-card p-6 shadow-glow sm:p-8",
              wide ? "max-w-[540px]" : "max-w-[470px]",
            )}
          >
            <div className="mb-6">
              <div className="mb-3 flex items-center gap-3">
                <IconTile name={icon} tone="brand" size={44} />
                {badge && (
                  <span className="rounded-full bg-soft px-3 py-1 text-xs font-bold text-pri">
                    {badge}
                  </span>
                )}
              </div>
              <h1 className="font-display text-[1.75rem] leading-[1.15] font-extrabold tracking-tight text-ink sm:text-[2.1rem]">
                {title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-mute sm:text-[15px]">{subtitle}</p>
            </div>
            {children}
            <p className="mt-6 border-t border-line pt-5 text-center text-sm leading-relaxed text-mute">
              {footer}
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
