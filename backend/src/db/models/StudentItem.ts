import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

/**
 * What a student keeps in the EngiMate 3.0 tools. One small collection holds many kinds
 * so every tool is saved to the student's own account. `key` stops duplicates (for example
 * the same standard saved twice). Limits per kind live in modules/items.
 */
export const ITEM_KINDS = [
  "saved", // bookmarks from the reference library
  "path", // learning paths
  "project", // scheduled projects
  "resume", // resume drafts
  "placement", // drives and offers the student tracks
  "vault", // password vault (already encrypted in the browser)
  "studio", // assignment studio drafts
  "feed", // custom news feeds and saved articles
  "github", // repository notes
] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

const StudentItemSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    kind: { type: String, enum: ITEM_KINDS, required: true },
    key: { type: String, maxlength: 200 },
    data: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false },
);
StudentItemSchema.index({ userId: 1, kind: 1, updatedAt: -1 });
StudentItemSchema.index(
  { userId: 1, kind: 1, key: 1 },
  { unique: true, partialFilterExpression: { key: { $type: "string" } } },
);

export type StudentItemDoc = InferSchemaType<typeof StudentItemSchema>;
export const StudentItem = defineModel("StudentItem", StudentItemSchema);
