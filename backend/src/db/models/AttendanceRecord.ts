import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// One class on one day.
const AttendanceRecordSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    subject: { type: String, required: true },
    /** calendar date in India, YYYY-MM-DD */
    date: { type: String, required: true },
    /** start time of the class, so two classes of a subject on one day stay separate */
    start: { type: String, default: "" },
    status: { type: String, enum: ["present", "absent", "cancelled"], required: true },
  },
  { timestamps: true },
);
AttendanceRecordSchema.index({ userId: 1, date: -1, subject: 1, start: 1 }, { unique: true });

export type AttendanceRecordDoc = InferSchemaType<typeof AttendanceRecordSchema>;
export const AttendanceRecord = defineModel("AttendanceRecord", AttendanceRecordSchema);
