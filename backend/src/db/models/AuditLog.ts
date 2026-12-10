import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

const AuditLogSchema = new Schema(
  {
    actorId: { type: ObjectId, ref: "User" },
    action: { type: String, required: true },
    targetType: String,
    targetId: String,
    ip: String,
    meta: Schema.Types.Mixed,
    at: { type: Date, default: Date.now },
  },
  { timestamps: false },
);
AuditLogSchema.index({ targetType: 1, targetId: 1 });
AuditLogSchema.index({ actorId: 1, at: -1 });

export type AuditLogDoc = InferSchemaType<typeof AuditLogSchema>;
export const AuditLog = defineModel("AuditLog", AuditLogSchema);
