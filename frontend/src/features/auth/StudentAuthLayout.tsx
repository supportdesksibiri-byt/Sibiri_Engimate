import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import portrait from "@/assets/civil-engineer-on-site.jpg";
import { Icon } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";

export function StudentAuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  const { t } = useTranslation();

  return (
    <div className="bg-card">
      <div className="mx-auto grid min-h-dvh max-w-[1600px] grid-rows-[auto_auto_1fr] lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-5 lg:p-5">
        <header className="flex items-center justify-between gap-4 px-5 py-3.5 sm:px-7 lg:col-start-2 lg:row-start-1 lg:min-h-11 lg:justify-end lg:px-4 lg:py-0">
          <Logo size="sm" className="lg:hidden" />
          <Link
            to="/"
            className="hidden items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium text-mute no-underline hover:text-pri lg:inline-flex"
          >
            <Icon name="arrow" size={17} className="rotate-180" />
            {t("auth.backHome")}
          </Link>
          <ThemeToggle />
        </header>

        <aside className="relative isolate mx-4 flex min-h-44 items-end overflow-hidden rounded-[20px] bg-[#160a19] text-white sm:mx-6 sm:min-h-56 lg:sticky lg:top-5 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mx-0 lg:h-[calc(100dvh-2.5rem)] lg:min-h-[32rem] lg:self-start lg:rounded-[28px]">
          <img
            src={portrait}
            alt=""
            width={1086}
            height={1448}
            fetchPriority="high"
            className="absolute inset-0 -z-20 size-full object-cover object-[center_5%] lg:object-[56%_18%]"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#160a19f5,#160a199c_44%,transparent_85%)] lg:bg-[linear-gradient(0deg,#160a19,#160a19a6_24%,transparent_57%,#160a1999)]" />
          <Logo size="sm" onDark className="absolute top-8 left-8 hidden lg:flex xl:left-11" />
          <div className="px-5 pt-12 pb-5 sm:px-8 sm:pb-7 lg:px-8 lg:pb-9 xl:px-11 xl:pb-11">
            <span
              aria-hidden="true"
              className="mb-3 block h-0.5 w-8 rounded-full bg-[#ffc878] lg:mb-5 lg:w-10"
            />
            <p className="font-display text-[clamp(1.4rem,4vw,2rem)] leading-[1.12] font-bold tracking-tight lg:text-[clamp(2.35rem,3.6vw,4.25rem)] lg:tracking-[-0.045em]">
              {t("auth.labHeadline")}{" "}
              <span className="block text-[#ffc878]">{t("auth.careerHeadline")}</span>
            </p>
            <p className="mt-4 hidden max-w-sm text-base leading-relaxed text-[#f0e5f1] lg:block">
              {t("auth.studentTools")}
            </p>
          </div>
        </aside>

        <main className="grid min-w-0 items-start justify-items-center px-5 pt-8 pb-10 sm:px-8 lg:col-start-2 lg:row-start-2 lg:place-items-center lg:px-12 lg:py-7">
          <div className="w-full max-w-[460px]">
            <div className="mb-6 sm:mb-7">
              <h1 className="font-display text-3xl leading-[1.14] font-bold tracking-[-0.045em] text-ink sm:text-[2.5rem]">
                {title}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-mute sm:text-[15px]">{subtitle}</p>
            </div>
            {children}
            <p className="mt-5 border-t border-line pt-5 text-center text-sm leading-relaxed text-mute">
              {footer}
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
