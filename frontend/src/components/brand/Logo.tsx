import { Link } from "react-router-dom";
import logo from "@/assets/engimate-logo.webp";
import { cn } from "@/components/ui/cn";

/** "Engi" in ink + "Mate" in amber, next to the E-orbit mark. */
export function Logo({
  to = "/",
  size = "md",
  onDark = false,
  className,
}: {
  to?: string;
  size?: "sm" | "md";
  onDark?: boolean;
  className?: string;
}) {
  const big = size === "md";
  return (
    <Link to={to} className={cn("flex items-center gap-2.5 no-underline", className)}>
      <span
        className={cn(
          "flex items-center justify-center rounded-xl bg-(--logo-chip)",
          big ? "size-11" : "size-10",
        )}
      >
        <img src={logo} alt="" className={big ? "w-10" : "w-9"} />
      </span>
      <span
        className={cn(
          "font-display font-bold tracking-tight",
          onDark ? "text-white" : "text-ink",
          big ? "text-[22px]" : "text-xl",
        )}
      >
        Engi<span className="text-amb">Mate</span>
      </span>
    </Link>
  );
}
