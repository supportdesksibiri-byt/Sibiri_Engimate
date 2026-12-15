import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// A saved study mind map (F-36): a title, its branches and the points under each.
const MindMapSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    branches: [{ _id: false, title: { type: String, required: true }, points: [String] }],
  },
  { timestamps: true },
);
MindMapSchema.index({ userId: 1, updatedAt: -1 });

export type MindMapDoc = InferSchemaType<typeof MindMapSchema>;
export const MindMap = defineModel("MindMap", MindMapSchema);
