import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// Community questions and answers (F-64, F-65). Votes and reports keep who did them,
// so one person counts once; those ids are never sent to the browser.

export const COMMUNITY_TOPICS = [
  "Mathematics",
  "Physics",
  "Programming",
  "Labs",
  "Exams",
  "Placements",
] as const;

const votesAndReports = {
  voterIds: [{ type: ObjectId, ref: "User" }],
  voteCount: { type: Number, default: 0 },
  reporterIds: [{ type: ObjectId, ref: "User" }],
  reportCount: { type: Number, default: 0 },
};

const CommunityQuestionSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    details: { type: String, default: "" },
    topic: { type: String, enum: COMMUNITY_TOPICS, required: true },
    answerCount: { type: Number, default: 0 },
    /** the answer the asker marked as helpful */
    acceptedAnswerId: { type: ObjectId, ref: "CommunityAnswer", default: null },
    ...votesAndReports,
  },
  { timestamps: true },
);
CommunityQuestionSchema.index({ createdAt: -1 });
CommunityQuestionSchema.index({ topic: 1, createdAt: -1 });
CommunityQuestionSchema.index({ voteCount: -1, createdAt: -1 });
CommunityQuestionSchema.index({ userId: 1, createdAt: -1 });
CommunityQuestionSchema.index({ reportCount: -1 });

const CommunityAnswerSchema = new Schema(
  {
    questionId: { type: ObjectId, ref: "CommunityQuestion", required: true },
    userId: { type: ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
    ...votesAndReports,
  },
  { timestamps: true },
);
CommunityAnswerSchema.index({ questionId: 1, voteCount: -1, createdAt: 1 });
CommunityAnswerSchema.index({ reportCount: -1 });

export type CommunityQuestionDoc = InferSchemaType<typeof CommunityQuestionSchema>;
export type CommunityAnswerDoc = InferSchemaType<typeof CommunityAnswerSchema>;
export const CommunityQuestion = defineModel("CommunityQuestion", CommunityQuestionSchema);
export const CommunityAnswer = defineModel("CommunityAnswer", CommunityAnswerSchema);
