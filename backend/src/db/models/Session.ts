import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

const SessionSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true, index: true },
    refreshTokenHash: { type: String, required: true },
    passwordVersion: { type: Number, default: 0 },
    device: String,
    ip: String,
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
  },
  { timestamps: true },
);
SessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export type SessionDoc = InferSchemaType<typeof SessionSchema>;
export const Session = defineModel("Session", SessionSchema);
