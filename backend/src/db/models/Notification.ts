import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

const NotificationSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true },
    type: { type: String, required: true },
    title: { type: String, required: true },
    body: String,
    taskId: { type: ObjectId, ref: "Task" },
    readAt: Date,
  },
  { timestamps: true },
);
NotificationSchema.index({ userId: 1, createdAt: -1 });
// old notifications are removed automatically after 90 days
NotificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export type NotificationDoc = InferSchemaType<typeof NotificationSchema>;
export const Notification = defineModel("Notification", NotificationSchema);
