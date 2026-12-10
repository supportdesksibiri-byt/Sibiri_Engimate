import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// Subject -> Unit -> Topic. A subject belongs to MANY branches so common
// first-year content is stored once (SRS 4.3).
const SubjectSchema = new Schema(
  {
    regulationId: { type: ObjectId, ref: "Regulation", required: true },
    code: { type: String, required: true },
    name: { type: String, required: true },
    semester: { type: Number, required: true, min: 1, max: 10 },
    credits: Number,
    branchIds: [{ type: ObjectId, ref: "Branch" }],
    type: { type: String, enum: ["theory", "lab"], default: "theory" },
  },
  { timestamps: true },
);
SubjectSchema.index({ regulationId: 1, code: 1 }, { unique: true });
SubjectSchema.index({ branchIds: 1, semester: 1 });

const UnitSchema = new Schema(
  {
    subjectId: { type: ObjectId, ref: "Subject", required: true },
    number: { type: Number, required: true },
    title: { type: String, required: true },
    hours: Number,
  },
  { timestamps: true },
);
UnitSchema.index({ subjectId: 1, number: 1 }, { unique: true });

const TopicSchema = new Schema(
  {
    unitId: { type: ObjectId, ref: "Unit", required: true },
    subjectId: { type: ObjectId, ref: "Subject", required: true, index: true },
    title: { type: String, required: true },
    order: { type: Number, default: 0 },
    prerequisiteTopicIds: [{ type: ObjectId, ref: "Topic" }],
    isBridge: { type: Boolean, default: false },
  },
  { timestamps: true },
);
TopicSchema.index({ unitId: 1, order: 1 });

export type SubjectDoc = InferSchemaType<typeof SubjectSchema>;
export const Subject = defineModel("Subject", SubjectSchema);
export const Unit = defineModel("Unit", UnitSchema);
export const Topic = defineModel("Topic", TopicSchema);
