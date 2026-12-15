import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/brand/Icon";
import { cn } from "./cn";

export type Tone = "soft" | "brand" | "amber";

const TONES: Record<Tone, string> = {
  soft: "bg-soft text-pri",
  brand: "bg-brand text-white shadow-glow",
  amber: "bg-sun text-onamb",
};

/** The app's signature icon: a rounded tile with a two-tone (filled and outlined) drawing. */
export function IconTile({
  name,
  tone = "soft",
  size = 40,
  className,
}: {
  name: IconName;
  tone?: Tone;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center rounded-[30%]",
        TONES[tone],
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Icon name={name} size={Math.round(size * 0.52)} fill="currentColor" fillOpacity={0.18} />
    </span>
  );
}

/** Heading of a card: its icon, its name and something small on the right. */
export function CardHeader({
  icon,
  title,
  tone,
  aside,
}: {
  icon: IconName;
  title: string;
  tone?: Tone;
  aside?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3">
      <IconTile name={icon} tone={tone} />
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {aside && <div className="ml-auto text-sm">{aside}</div>}
    </div>
  );
}
