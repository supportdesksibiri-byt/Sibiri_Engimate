import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import sitePhoto from "@/assets/civil-engineer-on-site.jpg";
import labPhoto from "@/assets/engineering-student-lab.jpg";
import { Icon, type IconName } from "@/components/brand/Icon";
import { buttonStyles, cn } from "@/components/ui";
import type { SiteConfig } from "@/features/site-cms/types";
import { Reveal } from "./Reveal";
import { container, eyebrow, h2, lead } from "./styles";

type Chapter = {
  id: string;
  title: string;
  caption: string;
  icon: IconName;
  badge: string;
  previewTitle: string;
  previewLine: string;
  photo: "lab" | "site";
};

const CHAPTERS: Chapter[] = [
  {
    id: "c1",
    title: "01 · Lab & Syllabus",
    caption: "Every unit, formula sheet and lab manual mapped to your exact university semester.",
    icon: "book",
    badge: "Unit 1–5 mapped",
    previewTitle: "Basic Electrical · BS-EE101",
    previewLine: "Kirchhoff's Laws · Formula sheet + 12 solved numericals",
    photo: "lab",
  },
  {
    id: "c2",
    title: "02 · Offline AI",
    caption: "Ask engineering doubts in English, বাংলা or हिन्दी — even offline in your hostel.",
    icon: "chat",
    badge: "Works offline",
    previewTitle: "AI Doubt Solver",
    previewLine: "Step-by-step derivation citing your unit notes",
    photo: "lab",
  },
  {
    id: "c3",
    title: "03 · Exam & PYQs",
    caption: "Spot the most-repeated semester questions and build a day-by-day revision plan.",
    icon: "exam",
    badge: "Exam mode ready",
    previewTitle: "Previous-Year Papers",
    previewLine: "Asked 4 times (2019, 2021, 2023, 2024) · 5 marks",
    photo: "site",
  },
  {
    id: "c4",
    title: "04 · Field & Career",
    caption: "Four-year branch roadmaps, core software guides, projects and placement prep.",
    icon: "rocket",
    badge: "30 branches",
    previewTitle: "Branch Career Roadmap",
    previewLine: "Core skills, mini-projects and internship checklist",
    photo: "site",
  },
];

function toEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtube.com") && u.searchParams.get("v")) {
      return `https://www.youtube.com/embed/${u.searchParams.get("v")}`;
    }
    if (u.hostname === "youtu.be" && u.pathname.length > 1) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes("vimeo.com") && /^\/\d+/.test(u.pathname)) {
      return `https://player.vimeo.com/video${u.pathname}`;
    }
    return null;
  } catch {
    return null;
  }
}

export function ShowcaseMedia({ showcase }: { showcase: SiteConfig["showcase"] }) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing || showcase.videoUrl) return;
    const timer = window.setInterval(() => {
      setChapterIdx((i) => (i + 1) % CHAPTERS.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [playing, showcase.videoUrl]);

  const chapter = CHAPTERS[chapterIdx]!;
  const primaryImg = showcase.imageUrl || labPhoto;
  const secondaryImg = showcase.secondaryImageUrl || sitePhoto;
  const activeImg = chapter.photo === "lab" ? primaryImg : secondaryImg;
  const embedUrl = showcase.videoUrl ? toEmbedUrl(showcase.videoUrl) : null;

  return (
    <section aria-label="Product walkthrough" className={`${container} py-24`}>
      <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_0.85fr]">
        <Reveal>
          <div className="overflow-hidden rounded-[28px] border border-line bg-card shadow-glow-lg">
            {showcase.videoUrl ? (
              <div className="relative aspect-video bg-[#160a24]">
                {embedUrl ? (
                  <iframe
                    src={embedUrl}
                    title={showcase.title}
                    className="size-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={showcase.videoUrl}
                    poster={showcase.videoPosterUrl || primaryImg}
                    controls
                    playsInline
                    className="size-full object-cover"
                  />
                )}
              </div>
            ) : (
              <div className="relative aspect-[16/10] overflow-hidden bg-[#1b092e] text-white">
                <img
                  src={activeImg}
                  alt={chapter.title}
                  loading="lazy"
                  className="size-full object-cover object-[center_22%] transition-all duration-700"
                />
                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(27,9,46,0.35)_0%,rgba(27,9,46,0.22)_38%,rgba(27,9,46,0.92)_100%)]" />

                <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2 sm:inset-x-6 sm:top-5">
                  <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/35 px-3 py-1 text-xs font-semibold text-[#ffc94d] backdrop-blur-md">
                    <span className="size-2 animate-pulse-soft rounded-full bg-[#ffb300]" />
                    Interactive walkthrough
                  </span>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    aria-label={playing ? "Pause walkthrough" : "Play walkthrough"}
                    className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition hover:bg-white/20"
                  >
                    <Icon name={playing ? "pause" : "play"} size={15} strokeWidth={2.4} />
                  </button>
                </div>

                <div className="absolute inset-x-4 bottom-4 space-y-3 sm:inset-x-6 sm:bottom-5">
                  <div className="rounded-2xl border border-white/20 bg-[#1f0e38]/85 p-4 backdrop-blur-md">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-sun text-onamb">
                          <Icon name={chapter.icon} size={16} />
                        </span>
                        <span className="font-display text-sm font-bold">
                          {chapter.previewTitle}
                        </span>
                      </div>
                      <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold text-[#ffc94d]">
                        {chapter.badge}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-white/85">{chapter.previewLine}</p>
                  </div>
                  <p className="text-sm leading-snug text-white/90">{chapter.caption}</p>
                </div>
              </div>
            )}

            {!showcase.videoUrl && (
              <div className="grid grid-cols-2 gap-1.5 border-t border-line bg-bg2/60 p-2 sm:grid-cols-4">
                {CHAPTERS.map((ch, idx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      setChapterIdx(idx);
                      setPlaying(false);
                    }}
                    className={cn(
                      "cursor-pointer rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition",
                      idx === chapterIdx
                        ? "bg-brand text-white shadow-sm"
                        : "text-mute hover:bg-card hover:text-pri",
                    )}
                  >
                    {ch.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        </Reveal>

        <Reveal delay={100} className="space-y-5">
          <div className={eyebrow}>{showcase.eyebrow}</div>
          <h2 className={h2}>{showcase.title}</h2>
          <p className={lead}>{showcase.subtitle}</p>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="overflow-hidden rounded-2xl border border-line bg-card p-2">
              <img
                src={primaryImg}
                alt="Engineering student working in electronics lab"
                loading="lazy"
                className="h-24 w-full rounded-xl object-cover object-[center_20%]"
              />
              <div className="mt-2 px-1 text-xs font-semibold text-ink">Labs & practicals</div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-line bg-card p-2">
              <img
                src={secondaryImg}
                alt="Engineering graduate reviewing project blueprints"
                loading="lazy"
                className="h-24 w-full rounded-xl object-cover object-[center_18%]"
              />
              <div className="mt-2 px-1 text-xs font-semibold text-ink">Core branch careers</div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link to={showcase.cta.to} className={buttonStyles("primary", "lg")}>
              {showcase.cta.label} <Icon name="arrow" size={18} strokeWidth={2.2} />
            </Link>
            <a href="#demo" className={buttonStyles("outline", "lg")}>
              Try live demo
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
