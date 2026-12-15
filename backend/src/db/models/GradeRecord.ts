import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// A student's saved result for one semester. Points are stored with each entry so an old result
// does not change if the university changes its scale later.
const GradeRecordSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    semester: { type: Number, required: true, min: 1, max: 10 },
    entries: [
      {
        _id: false,
        name: { type: String, required: true },
        credits: { type: Number, required: true },
        grade: { type: String, required: true },
        points: { type: Number, required: true },
      },
    ],
    credits: { type: Number, required: true },
    creditPoints: { type: Number, required: true },
    sgpa: { type: Number, required: true },
  },
  { timestamps: true },
);
GradeRecordSchema.index({ userId: 1, semester: 1 }, { unique: true });

export type GradeRecordDoc = InferSchemaType<typeof GradeRecordSchema>;
export const GradeRecord = defineModel("GradeRecord", GradeRecordSchema);
