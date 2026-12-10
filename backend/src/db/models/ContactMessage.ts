import { Schema, type InferSchemaType } from "mongoose";
import { defineModel } from "./helpers";

const ContactSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
    message: { type: String, required: true },
    status: { type: String, enum: ["new", "read", "replied", "spam"], default: "new" },
    ip: String,
  },
  { timestamps: true },
);
ContactSchema.index({ status: 1, createdAt: -1 });

export type ContactDoc = InferSchemaType<typeof ContactSchema>;
export const ContactMessage = defineModel("ContactMessage", ContactSchema);
