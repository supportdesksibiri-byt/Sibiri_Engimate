import { Schema, type InferSchemaType } from "mongoose";
import { BRANCH_FAMILIES } from "#shared";
import { defineModel } from "./helpers";

const BranchSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, lowercase: true },
    name: { type: String, required: true },
    family: { type: String, enum: BRANCH_FAMILIES, required: true, index: true },
    overview: String,
    careers: [String],
    software: [String],
    starterSkills: [String],
    gatePaper: String,
    newsFeeds: [String],
  },
  { timestamps: true },
);

export type BranchDoc = InferSchemaType<typeof BranchSchema>;
export const Branch = defineModel("Branch", BranchSchema);
