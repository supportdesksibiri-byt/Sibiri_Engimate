import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// Exam questions. For now these are previous year questions (F-27); `source` leaves room for
// teacher-written and AI-generated ones, which will need approval before students see them.
const QuestionSchema = new Schema(
  {
    subjectId: { type: ObjectId, ref: "Subject", required: true },
    unitId: { type: ObjectId, ref: "Unit" },
    topicId: { type: ObjectId, ref: "Topic" },
    text: { type: String, required: true, trim: true, maxlength: 4000 },
    marks: { type: Number, required: true, min: 1, max: 100 },
    year: { type: Number, required: true, min: 2000, max: 2100 },
    /** MAKAUT holds an odd (December) and an even (June) semester exam */
    session: { type: String, enum: ["odd", "even"], required: true },
    number: { type: String, trim: true, maxlength: 12 },
    source: { type: String, enum: ["pyq", "teacher", "ai"], default: "pyq" },
    approved: { type: Boolean, default: true },
  },
  { timestamps: true },
);
QuestionSchema.index({ subjectId: 1, year: -1, session: 1, text: 1 }, { unique: true });
QuestionSchema.index({ subjectId: 1, unitId: 1 });
QuestionSchema.index({ topicId: 1 });

export type QuestionDoc = InferSchemaType<typeof QuestionSchema>;
export const Question = defineModel("Question", QuestionSchema);
