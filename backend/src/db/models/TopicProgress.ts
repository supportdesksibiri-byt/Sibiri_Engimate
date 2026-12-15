import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// One document per student per topic they have started. "Not started" is simply no document.
const TopicProgressSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    topicId: { type: ObjectId, ref: "Topic", required: true, index: true },
    subjectId: { type: ObjectId, ref: "Subject", required: true },
    status: { type: String, enum: ["learning", "done"], required: true },
    completedAt: Date,
  },
  { timestamps: true },
);
TopicProgressSchema.index({ userId: 1, topicId: 1 }, { unique: true });
TopicProgressSchema.index({ userId: 1, subjectId: 1 });

export type TopicProgressDoc = InferSchemaType<typeof TopicProgressSchema>;
export const TopicProgress = defineModel("TopicProgress", TopicProgressSchema);
