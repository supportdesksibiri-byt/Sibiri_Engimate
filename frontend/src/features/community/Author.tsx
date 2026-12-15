import type { Author as Person } from "./api";
import { when } from "./when";

const initials = (name: string) =>
  name
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

export function Author({ author, createdAt }: { author: Person; createdAt: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-xs text-mute">
      <span
        aria-hidden="true"
        className="flex size-7 shrink-0 items-center justify-center rounded-[30%] bg-soft font-display text-[11px] font-bold text-pri"
      >
        {initials(author.name)}
      </span>
      <span className="min-w-0 break-words">
        <b className="text-ink">{author.name}</b> · {author.about} · {when(createdAt)}
      </span>
    </span>
  );
}
