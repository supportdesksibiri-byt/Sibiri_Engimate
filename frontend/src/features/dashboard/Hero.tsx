import { Link } from "react-router-dom";
import { Icon, type IconName } from "@/components/brand/Icon";
import { IconTile, type Tone } from "@/components/ui";

const DOUBT_PROMPTS = [
  "Explain Kirchhoff's laws simply",
  "Rolle's theorem with an example",
  "বাংলায় বোঝাও: pointers in C",
];

/** The floating icons around the banner's rings. */
const ORBIT: { icon: IconName; place: string; float: string; tone: Tone }[] = [
  { icon: "book", place: "top-2 left-8", float: "animate-floaty", tone: "amber" },
  { icon: "flask", place: "top-10 right-2", float: "animate-floaty2", tone: "soft" },
  { icon: "rocket", place: "bottom-3 left-2", float: "animate-floaty2", tone: "soft" },
  { icon: "nodes", place: "right-12 bottom-0", float: "animate-floaty", tone: "amber" },
];

/** Welcome banner of the Home page, with the doubt box built in. */
export function Hero({ name, semester }: { name: string; semester?: number }) {
  const now = new Date();
  const hour = now.getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const date = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });

  return (
    <section className="relative mt-5 animate-rise overflow-hidden rounded-[28px] bg-brand px-5 py-6 text-white shadow-glow sm:px-8 sm:py-8">
      <div
        aria-hidden="true"
        className="absolute -top-24 -right-16 size-80 rounded-full bg-white/8"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 left-1/3 size-72 rounded-full bg-[#ffb300]/15"
      />

      <div className="relative flex items-center gap-8">
        <div className="min-w-0 flex-1">
          <p className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
            {date}
            {semester ? ` · Semester ${semester}` : ""}
          </p>
          <h1 className="mt-3 font-display text-[26px] leading-tight font-extrabold tracking-tight sm:text-4xl">
            {greeting}, <span className="text-[#ffc94d]">{name}</span>
          </h1>
          <p className="mt-1.5 text-[15px] text-white/80">What do you want to learn today?</p>

          <Link
            to="/student/ai"
            className="mt-5 flex max-w-xl items-center gap-3 rounded-2xl bg-white py-2 pr-2 pl-4 text-[15px] text-[#5b5070] no-underline transition hover:-translate-y-0.5 hover:shadow-[0_14px_30px_rgba(0,0,0,0.25)]"
          >
            <span className="min-w-0 flex-1 truncate">Ask a doubt from your syllabus...</span>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-sun text-onamb">
              <Icon name="arrow" size={18} strokeWidth={2.4} />
            </span>
          </Link>
          <div className="mt-3 flex flex-wrap gap-2">
            {DOUBT_PROMPTS.map((prompt) => (
              <Link
                key={prompt}
                to="/student/ai"
                state={{ prompt }}
                className="rounded-full border border-white/25 px-3 py-1.5 text-[13px] font-semibold text-white no-underline transition-colors hover:bg-white/15"
              >
                {prompt}
              </Link>
            ))}
          </div>
        </div>

        <div aria-hidden="true" className="relative hidden size-56 shrink-0 xl:block">
          <div className="absolute inset-4 rounded-full border border-dashed border-white/30" />
          <div className="absolute inset-14 rounded-full border border-white/20" />
          <span className="absolute inset-[4.75rem] flex items-center justify-center rounded-full bg-white font-display text-2xl font-extrabold text-[#6a1b9a]">
            E
          </span>
          {ORBIT.map((o) => (
            <span key={o.icon} className={`absolute ${o.place} ${o.float}`}>
              <IconTile name={o.icon} tone={o.tone} size={46} className="shadow-lg" />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
