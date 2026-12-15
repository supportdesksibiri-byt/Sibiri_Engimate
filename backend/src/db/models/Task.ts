import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// A student's assignment or to-do with a deadline (F-43).
const TaskSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    title: { type: String, required: true },
    subject: String,
    notes: String,
    dueAt: { type: Date, required: true },
    status: { type: String, enum: ["pending", "done"], default: "pending" },
    completedAt: Date,
    /** the closest reminder already sent, in hours before the deadline */
    lastReminder: Number,
  },
  { timestamps: true },
);
TaskSchema.index({ userId: 1, status: 1, dueAt: 1 });
TaskSchema.index({ status: 1, dueAt: 1 }); // the reminder job scans all users

export type TaskDoc = InferSchemaType<typeof TaskSchema>;
export const Task = defineModel("Task", TaskSchema);
