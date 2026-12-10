import { useTheme } from "@/lib/theme";
import { cn } from "@/components/ui/cn";

const STARS = [
  { x: 9, y: 9, s: 2, d: "0s" },
  { x: 17, y: 22, s: 1.5, d: ".6s" },
  { x: 23, y: 8, s: 1.5, d: "1.1s" },
  { x: 13, y: 15, s: 1, d: "1.6s" },
];

/** Day/night switch: a sky track (clouds by day, stars by night) and a knob that morphs sun to moon. */
export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggle}
      role="switch"
      aria-checked={dark}
      aria-label="Dark mode"
      className={cn(
        "group relative h-[34px] w-16 shrink-0 cursor-pointer overflow-hidden rounded-full border p-[3px] transition-[background,border-color,box-shadow] duration-700",
        dark
          ? "border-[#3b2a63] bg-[linear-gradient(180deg,#1a1130,#0d0818)] shadow-[inset_0_2px_6px_rgba(0,0,0,.5)]"
          : "border-[#e6ddf1] bg-[linear-gradient(180deg,#fff1c7,#f1e6fa)] shadow-[inset_0_2px_6px_rgba(106,27,154,.12)]",
      )}
    >
      {/* stars (night) */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 transition-all duration-700",
          dark ? "translate-y-0 opacity-100" : "-translate-y-3 opacity-0",
        )}
      >
        {STARS.map((st) => (
          <span
            key={st.x}
            className="absolute animate-pulse-soft rounded-full bg-white"
            style={{
              left: st.x + 22,
              top: st.y,
              width: st.s * 2,
              height: st.s * 2,
              animationDelay: st.d,
            }}
          />
        ))}
      </span>
      {/* clouds (day) */}
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute right-2 bottom-1 transition-all duration-700",
          dark ? "translate-y-4 opacity-0" : "translate-y-0 opacity-100",
        )}
      >
        <span className="absolute right-0 bottom-0 h-2.5 w-5 rounded-full bg-white/90" />
        <span className="absolute right-3 bottom-1 h-2.5 w-3.5 rounded-full bg-white/90" />
      </span>

      {/* knob */}
      <span
        className={cn(
          "relative flex size-[26px] items-center justify-center rounded-full transition-all duration-700 ease-[cubic-bezier(.5,-0.4,.3,1.5)]",
          dark
            ? "translate-x-[30px] rotate-[360deg] bg-[#f6eeff] shadow-[0_0_14px_rgba(201,155,242,.7)]"
            : "translate-x-0 bg-amb shadow-[0_0_16px_rgba(255,179,0,.75)] group-hover:scale-105",
        )}
      >
        {/* sun */}
        <svg
          viewBox="0 0 24 24"
          width="16"
          height="16"
          fill="none"
          stroke="#2a1747"
          strokeWidth="2.2"
          strokeLinecap="round"
          aria-hidden="true"
          className={cn(
            "absolute transition-all duration-500",
            dark ? "scale-0 -rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100",
          )}
        >
          <circle cx="12" cy="12" r="4" fill="#2a1747" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
        {/* moon */}
        <svg
          viewBox="0 0 24 24"
          width="15"
          height="15"
          fill="#4a148c"
          stroke="#4a148c"
          strokeWidth="1.5"
          strokeLinejoin="round"
          aria-hidden="true"
          className={cn(
            "absolute transition-all duration-500",
            dark ? "scale-100 rotate-0 opacity-100" : "scale-0 rotate-90 opacity-0",
          )}
        >
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        </svg>
      </span>
    </button>
  );
}
