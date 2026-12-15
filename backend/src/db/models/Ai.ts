import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// A student's chat with the AI doubt solver (F-34).
const AiConversationSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    /** the first question, shortened */
    title: { type: String, required: true },
    messages: [
      {
        _id: false,
        role: { type: String, enum: ["user", "assistant"], required: true },
        content: { type: String, required: true },
        at: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);
AiConversationSchema.index({ userId: 1, updatedAt: -1 });

// questions asked per user per day (date in India), for the daily limit
const AiUsageSchema = new Schema({
  userId: { type: ObjectId, ref: "User", required: true },
  date: { type: String, required: true },
  count: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now, expires: 40 * 24 * 60 * 60 },
});
AiUsageSchema.index({ userId: 1, date: 1 }, { unique: true });

export type AiConversationDoc = InferSchemaType<typeof AiConversationSchema>;
export const AiConversation = defineModel("AiConversation", AiConversationSchema);
export const AiUsage = defineModel("AiUsage", AiUsageSchema);
