import { useQuery } from "@tanstack/react-query";
import { guideApi } from "@/features/guide/api";

/** One engineering term a day from the glossary. Nothing is shown if there is none. */
export function WordOfTheDay() {
  const terms = useQuery({ queryKey: ["glossary"], queryFn: guideApi.glossary });
  if (!terms.data?.length) return null;
  // the same word all day, the next one tomorrow (by the student's own calendar)
  const now = new Date();
  const day = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000;
  const word = terms.data[day % terms.data.length]!;
  return (
    <section className="rounded-[22px] bg-sun p-6 text-onamb">
      <h2 className="text-xs font-bold tracking-widest uppercase">Word of the day</h2>
      <p className="mt-1 font-display text-2xl font-extrabold break-words">{word.term}</p>
      <p className="mt-1 text-sm break-words">{word.meaning}</p>
      <p className="mt-3 text-xs font-semibold">Try using it in one sentence today.</p>
    </section>
  );
}
