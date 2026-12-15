import { Link } from "react-router-dom";
import { IconTile } from "@/components/ui";
import { STUDENT_NAV } from "@/portals/student/nav";

const SHORTCUTS = [
  "/student/syllabus",
  "/student/exams",
  "/student/mindmaps",
  "/student/labs",
  "/student/english",
  "/student/career",
];

export function QuickLinks() {
  return (
    <nav
      aria-label="Shortcuts"
      className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6"
    >
      {STUDENT_NAV.filter((item) => SHORTCUTS.includes(item.to)).map((item, i) => (
        <Link
          key={item.to}
          to={item.to}
          style={{ animationDelay: `${i * 60}ms` }}
          className="group animate-rise rounded-[20px] border border-line bg-card p-4 text-ink no-underline transition hover:border-pri hover:shadow-[0_14px_32px_var(--glow)]"
        >
          <IconTile
            name={item.icon}
            tone={i % 2 ? "amber" : "brand"}
            size={44}
            className="transition-transform duration-300 group-hover:-rotate-6"
          />
          <span className="mt-3 block font-display text-[15px] leading-tight font-semibold">
            {item.label}
          </span>
          <span className="mt-1 block text-xs text-mute">{item.hint}</span>
        </Link>
      ))}
    </nav>
  );
}
