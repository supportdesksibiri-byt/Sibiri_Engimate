import type { ButtonHTMLAttributes } from "react";
import { cn } from "./cn";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "amber" | "outline" | "ghost";
  size?: "md" | "lg";
  loading?: boolean;
};

export const buttonStyles = (
  variant: NonNullable<Props["variant"]> = "primary",
  size: NonNullable<Props["size"]> = "md",
) =>
  cn(
    "inline-flex cursor-pointer items-center justify-center gap-2 font-semibold no-underline transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_var(--glow)] disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 disabled:hover:shadow-none",
    size === "md" ? "rounded-xl px-5 py-2.5 text-[15px]" : "rounded-2xl px-6 py-4 text-base",
    {
      primary: "bg-btn text-white",
      amber: "bg-amb text-onamb",
      outline: "border border-line bg-card text-ink",
      ghost: "bg-transparent text-ink hover:bg-soft hover:shadow-none",
    }[variant],
  );

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={cn(buttonStyles(variant, size), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? "…" : children}
    </button>
  );
}
