import { Link } from "react-router-dom";
import { SiteLayout } from "@/components/site/SiteLayout";
import { linkClass } from "@/components/brand/AuthShell";
import { usePageMeta } from "@/lib/usePageMeta";
import { PageHero } from "./PageHero";

/** DRAFT - must be reviewed by a lawyer before public launch. */
const SECTIONS = [
  {
    title: "What we collect",
    text: "When you register: your name, email address and password (stored only as a one-way hash). During setup: your university, college, branch and semester. When you contact us: your name, email and message.",
  },
  {
    title: "Why we use it",
    text: "To create and protect your account, show content for your syllabus, send verification and reminder emails, and answer your messages. We ask for your consent when you sign up.",
  },
  {
    title: "Cookies and device storage",
    text: "We set one secure, httpOnly cookie to keep you signed in. Your browser also stores your light or dark theme and language choice.",
  },
  {
    title: "Google reCAPTCHA",
    text: "The sign-up and log-in pages use Google reCAPTCHA to block bots. Google receives information about your browser and device on those pages, may set its own cookies, and handles it under Google's Privacy Policy and Terms of Service.",
  },
  {
    title: "Voice and notes",
    text: "On the desktop app, audio and notes stay on your device unless you choose to sync them. Voice audio is not sent to third-party cloud AI.",
  },
  {
    title: "Your rights",
    text: "Under India's Digital Personal Data Protection Act, 2023 you can ask to see, correct, export or delete your data, and withdraw consent.",
  },
];

export default function PrivacyPage() {
  usePageMeta("Privacy - EngiMate", "How EngiMate handles your personal data.");
  return (
    <SiteLayout>
      <PageHero
        kicker="Privacy"
        title="How we handle your data"
        text="Draft policy, to be finalised before public launch."
      />
      <div className="mx-auto max-w-3xl space-y-8 px-6 py-16">
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h2 className="font-display text-xl font-bold">{s.title}</h2>
            <p className="mt-2 leading-relaxed text-mute">{s.text}</p>
          </section>
        ))}
        <p className="text-mute">
          Questions or a data request?{" "}
          <Link to="/contact" className={linkClass}>
            Contact us
          </Link>
          .
        </p>
      </div>
    </SiteLayout>
  );
}
