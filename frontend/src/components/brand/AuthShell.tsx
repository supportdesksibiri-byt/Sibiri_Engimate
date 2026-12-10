import type { ReactNode } from "react";
import { SiteLayout } from "@/components/site/SiteLayout";
import { Card } from "@/components/ui";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

/** Centered card layout shared by admin login, email verification and contact. */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
  site,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  /** show the public site header and footer (contact page) instead of the minimal auth header */
  site?: boolean;
}) {
  const card = (
    <Card className="w-full max-w-md animate-pop space-y-5 p-6 shadow-glow sm:p-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-mute">{subtitle}</p>}
      </div>
      {children}
      {footer && <p className="text-sm text-mute">{footer}</p>}
    </Card>
  );

  if (site)
    return (
      <SiteLayout>
        <div className="grid place-items-center bg-hero px-4 py-16">{card}</div>
      </SiteLayout>
    );

  return (
    <div className="flex min-h-screen flex-col bg-hero">
      <header className="mx-auto flex w-full max-w-[1240px] items-center justify-between px-6 py-4">
        <Logo />
        <ThemeToggle />
      </header>
      <main className="grid flex-1 place-items-center px-4 pb-16">{card}</main>
    </div>
  );
}

export const linkClass = "font-semibold text-pri no-underline hover:underline";
