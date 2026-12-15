import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { Icon, type IconName } from "@/components/brand/Icon";

/** The violet banner at the top of a teacher or admin page. */
export function PageHeader({
  icon,
  title,
  hint,
  back,
}: {
  icon: IconName;
  title: ReactNode;
  hint?: ReactNode;
  back?: { to: string; label: string };
}) {
  return (
    <div className="relative overflow-hidden rounded-[22px] bg-brand p-6 text-white">
      {/* a large faded drawing of the page's icon */}
      <Icon
        name={icon}
        size={150}
        strokeWidth={1}
        className="pointer-events-none absolute -right-4 -bottom-8 text-white/15"
      />
      {back && (
        <Link
          to={back.to}
          className="relative mb-3 inline-block text-sm font-semibold text-white/85 no-underline hover:text-white"
        >
          {back.label}
        </Link>
      )}
      <div className="relative flex items-center gap-4">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-[30%] bg-white/15">
          <Icon name={icon} size={28} />
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold break-words">{title}</h1>
          {hint && <p className="mt-0.5 text-sm break-words text-white/80">{hint}</p>}
        </div>
      </div>
    </div>
  );
}
