import { container, eyebrow, lead } from "@/components/site/styles";

export function PageHero({ kicker, title, text }: { kicker: string; title: string; text: string }) {
  return (
    <section className="bg-hero">
      <div className={`${container} animate-rise py-16 text-center sm:py-20`}>
        <div className={eyebrow}>{kicker}</div>
        <h1 className="mx-auto mt-3 mb-4 max-w-3xl font-display text-[36px] leading-[1.1] font-extrabold tracking-[-0.03em] sm:text-5xl">
          {title}
        </h1>
        <p className={`${lead} mx-auto max-w-2xl`}>{text}</p>
      </div>
    </section>
  );
}
