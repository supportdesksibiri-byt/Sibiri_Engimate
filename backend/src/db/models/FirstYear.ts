import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// First-year help: survival guide (F-09), jargon dictionary (F-10) and checklist (F-11).
const GuideSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    summary: String,
    /** Markdown */
    body: { type: String, required: true },
    order: { type: Number, default: 0 },
    published: { type: Boolean, default: false },
  },
  { timestamps: true },
);

const GlossaryTermSchema = new Schema(
  {
    term: { type: String, required: true },
    meaning: { type: String, required: true },
  },
  { timestamps: true },
);
// "Backlog" and "backlog" are the same word
GlossaryTermSchema.index({ term: 1 }, { unique: true, collation: { locale: "en", strength: 2 } });

const ChecklistItemSchema = new Schema(
  {
    title: { type: String, required: true, unique: true },
    details: String,
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

// one document per item a student has ticked
const ChecklistTickSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    itemId: { type: ObjectId, ref: "ChecklistItem", required: true },
  },
  { timestamps: true },
);
ChecklistTickSchema.index({ userId: 1, itemId: 1 }, { unique: true });

export type GuideDoc = InferSchemaType<typeof GuideSchema>;
export const Guide = defineModel("Guide", GuideSchema);
export const GlossaryTerm = defineModel("GlossaryTerm", GlossaryTermSchema);
export const ChecklistItem = defineModel("ChecklistItem", ChecklistItemSchema);
export const ChecklistTick = defineModel("ChecklistTick", ChecklistTickSchema);
