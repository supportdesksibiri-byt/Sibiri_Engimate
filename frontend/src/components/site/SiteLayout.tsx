import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import sibiri from "@/assets/sibiri-logo.webp";
import { Icon } from "@/components/brand/Icon";
import { Logo } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/brand/ThemeToggle";
import { Button, buttonStyles } from "@/components/ui";
import { homeFor } from "@/app/roles";
import { useAuth } from "@/features/auth/AuthProvider";
import { container } from "./styles";

const NAV = [
  { to: "/#features", label: "Features" },
  { to: "/#branches", label: "Branches" },
  { to: "/colleges", label: "For colleges" },
  { to: "/pricing", label: "Pricing" },
  { to: "/about", label: "About" },
];

const FOOTER = [
  {
    title: "Product",
    links: [
      { to: "/#features", label: "Features" },
      { to: "/#modules", label: "All modules" },
      { to: "/pricing", label: "Pricing" },
      { to: "/colleges", label: "For colleges" },
    ],
  },
  {
    title: "Company",
    links: [
      { to: "/about", label: "About" },
      { to: "/contact", label: "Contact" },
      { to: "/#faq", label: "FAQ" },
    ],
  },
  {
    title: "Account",
    links: [
      { to: "/login", label: "Log in" },
      { to: "/register", label: "Create account" },
      { to: "/privacy", label: "Privacy" },
    ],
  },
];

function Header() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const home = user ? homeFor(user.role) : undefined;
  const signOut = (
    <Button variant="outline" onClick={() => void logout()}>
      Log out
    </Button>
  );

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <nav aria-label="Main" className={`${container} flex items-center gap-3 py-3 sm:gap-6`}>
        <Logo />
        <div className="ml-4 hidden gap-6 text-[15px] font-medium lg:flex">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="text-mute no-underline hover:text-pri">
              {n.label}
            </Link>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <ThemeToggle />
          {/* wrapper hides these on phones: the button's own display class would override `hidden` */}
          <div className="hidden items-center gap-3 sm:flex">
            {home === "/" ? (
              signOut
            ) : home ? (
              <Link to={home} className={buttonStyles("primary")}>
                Open dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-2 py-2.5 text-[15px] font-semibold text-ink no-underline"
                >
                  Log in
                </Link>
                <Link to="/register" className={buttonStyles("primary")}>
                  Get started free
                </Link>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label="Menu"
            className="flex size-10 cursor-pointer items-center justify-center rounded-xl border border-line bg-card lg:hidden"
          >
            <Icon name={open ? "close" : "menu"} />
          </button>
        </div>
      </nav>
      {open && (
        <div id="mobile-menu" className="animate-pop border-t border-line bg-card lg:hidden">
          <div className={`${container} flex flex-col gap-1 py-3`}>
            {NAV.map((n) => (
              <Link
                key={n.to}
                to={n.to}
                onClick={close}
                className="rounded-xl px-3 py-3 font-semibold text-ink no-underline hover:bg-soft"
              >
                {n.label}
              </Link>
            ))}
            <div className={`mt-2 grid gap-3 sm:hidden ${home === "/" ? "" : "grid-cols-2"}`}>
              {home === "/" ? (
                signOut
              ) : (
                <>
                  <Link to="/login" onClick={close} className={buttonStyles("outline")}>
                    Log in
                  </Link>
                  <Link
                    to={home ?? "/register"}
                    onClick={close}
                    className={buttonStyles("primary")}
                  >
                    {home ? "Dashboard" : "Sign up"}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line bg-bg">
      <div
        className={`${container} grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1fr]`}
      >
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-mute">
            One guide for your whole B.Tech journey, for every branch.
          </p>
          <div className="flex items-center gap-3 text-sm text-mute">
            <img src={sibiri} alt="SIBIRI Innovation logo" width={48} height={48} loading="lazy" />
            <span>
              A product of <strong className="text-ink">SIBIRI Innovation (OPC) Pvt Ltd</strong>,
              Kolkata
            </span>
          </div>
        </div>
        {FOOTER.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <div className="text-sm font-bold text-ink">{col.title}</div>
            <ul className="mt-3 space-y-2.5 text-sm">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-mute no-underline hover:text-pri">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className={`${container} py-4 text-xs text-mute`}>
          © {new Date().getFullYear()} SIBIRI Innovation (OPC) Pvt Ltd. Features roll out in phases.
        </div>
      </div>
    </footer>
  );
}

/** Header + footer for every public page. Handles /#section links and resets scroll between pages. */
export function SiteLayout({ children }: { children: ReactNode }) {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView?.();
    else window.scrollTo?.({ top: 0, behavior: "instant" });
  }, [pathname, hash, key]);

  return (
    <div className="page-landing min-h-screen overflow-x-clip bg-bg text-ink">
      <a
        href="#main"
        className="sr-only rounded-lg bg-btn px-4 py-2 font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50"
      >
        Skip to content
      </a>
      <Header />
      <main id="main">{children}</main>
      <Footer />
    </div>
  );
}
