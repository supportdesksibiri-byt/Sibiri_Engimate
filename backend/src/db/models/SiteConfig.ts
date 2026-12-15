import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

const SiteConfigSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: "default" },
    config: { type: Schema.Types.Mixed, required: true },
    updatedBy: { type: ObjectId, ref: "User" },
  },
  { timestamps: true },
);

export type SiteConfigDoc = InferSchemaType<typeof SiteConfigSchema>;
export const SiteConfig = defineModel("SiteConfig", SiteConfigSchema);
