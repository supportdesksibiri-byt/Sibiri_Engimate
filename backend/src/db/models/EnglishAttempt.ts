import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// One practice answer and the AI's feedback on it (F-54).
const EnglishAttemptSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    promptId: { type: String, required: true },
    task: { type: String, required: true },
    answer: { type: String, required: true },
    score: { type: Number, required: true, min: 0, max: 10 },
    corrected: { type: String, required: true },
    mistakes: [{ _id: false, wrong: String, right: String, why: String }],
    tips: [String],
  },
  { timestamps: true },
);
EnglishAttemptSchema.index({ userId: 1, createdAt: -1 });

export type EnglishAttemptDoc = InferSchemaType<typeof EnglishAttemptSchema>;
export const EnglishAttempt = defineModel("EnglishAttempt", EnglishAttemptSchema);
