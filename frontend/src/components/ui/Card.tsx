import type { HTMLAttributes } from "react";
import { cn } from "./cn";

export const Card = ({
  className,
  lift,
  ...rest
}: HTMLAttributes<HTMLDivElement> & { lift?: boolean }) => (
  <div
    className={cn(
      "rounded-[22px] border border-line bg-card p-6",
      lift && "transition duration-300 hover:-translate-y-1 hover:shadow-[0_14px_32px_var(--glow)]",
      className,
    )}
    {...rest}
  />
);
