import { Schema, type InferSchemaType } from "mongoose";
import { defineModel } from "./helpers";

const OtpSchema = new Schema(
  {
    email: { type: String, required: true, lowercase: true },
    purpose: { type: String, enum: ["verify", "reset"], required: true },
    codeHash: { type: String, required: true },
    attempts: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true },
    sentAt: Date,
    passwordVersion: Number,
  },
  { timestamps: true },
);
OtpSchema.index({ email: 1, purpose: 1 }, { unique: true });
OtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL

export type OtpDoc = InferSchemaType<typeof OtpSchema>;
export const OtpCode = defineModel("OtpCode", OtpSchema);
