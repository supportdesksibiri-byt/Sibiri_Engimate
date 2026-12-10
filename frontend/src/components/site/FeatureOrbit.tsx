import { useEffect, useState } from "react";
import logo from "@/assets/engimate-logo.webp";
import { Icon } from "@/components/brand/Icon";
import { cn } from "@/components/ui/cn";
import { FEATURE_COUNT, MODULES, type Module } from "@/content/product";

const STEP_MS = 3500;
/** The four everyday modules sit on the inner ring, the other eight on the outer ring. */
const INNER = ["m2", "m4", "m5", "m6"];
/**
 * radius = % of the stage; offset = start angle. Both rings turn together, with the inner items parked
 * in the gaps between outer ones, so icons and labels can never collide.
 */
const SECONDS = 60;
const RINGS = [
  { modules: MODULES.filter((m) => !INNER.includes(m.id)), radius: 45, offset: 0 },
  { modules: MODULES.filter((m) => INNER.includes(m.id)), radius: 26, offset: Math.PI / 8 },
];

const spin = (reverse = false) => ({
  animation: `spin ${SECONDS}s linear infinite ${reverse ? "reverse" : "normal"}`,
});

function Ring({
  modules,
  radius,
  offset,
  active,
  onPick,
}: {
  modules: Module[];
  radius: number;
  offset: number;
  active: string;
  onPick: (id: string) => void;
}) {
  return (
    <>
      <div
        aria-hidden="true"
        className="absolute rounded-full border border-dashed border-line"
        style={{ inset: `${50 - radius}%` }}
      />
      <div
        className="orbit-spin pointer-events-none absolute"
        style={{ inset: `${50 - radius}%`, ...spin() }}
      >
        {modules.map((m, i) => {
          const angle = (i / modules.length) * 2 * Math.PI - Math.PI / 2 + offset;
          const on = m.id === active;
          return (
            <div
              key={m.id}
              className="absolute size-0"
              style={{
                left: `${50 + 50 * Math.cos(angle)}%`,
                top: `${50 + 50 * Math.sin(angle)}%`,
              }}
            >
              {/* counter-rotation keeps every icon and label upright */}
              <div className="orbit-spin size-0" style={spin(true)}>
                <button
                  type="button"
                  onClick={() => onPick(m.id)}
                  aria-pressed={on}
                  className={cn(
                    "pointer-events-auto absolute flex size-9 -translate-1/2 cursor-pointer items-center justify-center rounded-2xl border shadow-glow transition duration-300 hover:scale-110 sm:size-11 xl:size-14",
                    on
                      ? "z-10 scale-110 border-transparent bg-amb text-onamb shadow-[0_0_28px_var(--amb)]"
                      : "border-line bg-card text-pri",
                  )}
                >
                  <Icon name={m.icon} className="size-[18px] sm:size-5 xl:size-6" />
                  <span
                    className={cn(
                      "absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded-md px-1.5 text-[10px] font-bold whitespace-nowrap max-[359px]:sr-only xl:text-xs",
                      // phones: only the highlighted label is drawn, the rest stay screen-reader only
                      on ? "bg-amb text-onamb" : "bg-hero/85 text-ink max-sm:sr-only",
                    )}
                  >
                    {m.short}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

/**
 * Hero visual: every product module orbits the logo, and the panel below spotlights them one by one,
 * so all features pass by. Pauses on hover/focus, has a pause button, and respects reduced motion.
 */
export function FeatureOrbit() {
  const [index, setIndex] = useState(() => MODULES.findIndex((m) => m.id === "m5"));
  const [playing, setPlaying] = useState(
    () => !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches,
  );
  const [held, setHeld] = useState(false);
  const mod = MODULES[index]!;

  useEffect(() => {
    if (!playing || held) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % MODULES.length), STEP_MS);
    return () => window.clearTimeout(id);
  }, [index, playing, held]);

  const pick = (id: string) => setIndex(MODULES.findIndex((m) => m.id === id));

  return (
    <div
      role="group"
      aria-label={`EngiMate: ${MODULES.length} modules, ${FEATURE_COUNT} features`}
      className={cn("orbit-stage mx-auto w-full max-w-[500px]", !playing && "orbit-paused")}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className="relative mx-auto aspect-square w-[calc(100%-24px)]">
        {RINGS.map((r) => (
          <Ring key={r.radius} {...r} active={mod.id} onPick={pick} />
        ))}
        {/* amber comet circling the other way */}
        <div
          aria-hidden="true"
          className="orbit-spin pointer-events-none absolute inset-[15%]"
          style={{ animation: "spin 14s linear infinite reverse" }}
        >
          <span className="absolute -top-1.5 left-1/2 size-3 rounded-full bg-amb shadow-[0_0_18px_var(--amb)]" />
        </div>
        <div
          aria-hidden="true"
          className="absolute inset-[39%] sm:inset-[37%] flex items-center justify-center rounded-full border border-line bg-card shadow-glow-lg"
        >
          <img src={logo} alt="" width={170} height={121} className="w-[76%]" />
        </div>
      </div>

      <div
        className="mt-5 min-h-[392px] max-[359px]:min-h-[492px] sm:min-h-[272px] rounded-[22px] border border-line bg-card p-5 shadow-glow"
        aria-live={playing && !held ? "off" : "polite"}
      >
        <div className="flex items-center gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-soft text-pri">
            <Icon name={mod.icon} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="font-display text-[15px] font-bold">{mod.name}</div>
            <div className="text-xs text-mute">
              {mod.features.length} {mod.features.length === 1 ? "feature" : "features"} · module{" "}
              {index + 1} of {MODULES.length}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? "Pause animation" : "Play animation"}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-line text-pri hover:bg-soft"
          >
            <Icon name={playing ? "pause" : "play"} size={16} strokeWidth={2.4} />
          </button>
        </div>
        <ul key={mod.id} className="mt-3.5 flex flex-wrap gap-1.5">
          {mod.features.map((f, i) => (
            <li
              key={f}
              className="animate-rise rounded-lg bg-soft px-2.5 py-1 text-xs font-semibold text-pri"
              style={{ animationDelay: `${i * 45}ms`, animationDuration: "0.4s" }}
            >
              {f}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
