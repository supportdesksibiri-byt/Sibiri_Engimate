/**
 * Loads the starter first-year content. Only adds what is missing, so edits made by the admin are
 * kept. Have a teacher check the text before students rely on it.
 */
import { readFileSync } from "node:fs";
import { ChecklistItem, GlossaryTerm, Guide } from "#db";

const content = JSON.parse(
  readFileSync(new URL("./first-year-content.json", import.meta.url), "utf8"),
) as {
  guides: { slug: string }[];
  glossary: { term: string }[];
  checklist: { title: string }[];
};

export async function seedFirstYearContent() {
  for (const g of content.guides)
    await Guide.updateOne(
      { slug: g.slug },
      { $setOnInsert: { ...g, published: true } },
      { upsert: true },
    );
  for (const t of content.glossary)
    await GlossaryTerm.updateOne({ term: t.term }, { $setOnInsert: t }, { upsert: true }).collation(
      { locale: "en", strength: 2 },
    );
  for (const c of content.checklist)
    await ChecklistItem.updateOne({ title: c.title }, { $setOnInsert: c }, { upsert: true });
  return `${content.guides.length} guides, ${content.glossary.length} words, ${content.checklist.length} checklist items`;
}
