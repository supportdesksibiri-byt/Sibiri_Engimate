import { Schema, type InferSchemaType } from "mongoose";
import { PLANS } from "#shared";
import { defineModel, ObjectId } from "./helpers";

const CollegeSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    universityId: { type: ObjectId, ref: "University", required: true, index: true },
    city: String,
    plan: { type: String, enum: PLANS, default: "free" },
    seats: { type: Number, default: 0 },
    admins: [{ type: ObjectId, ref: "User" }],
    settings: {
      cloudAI: { type: Boolean, default: true }, // college can disable cloud AI fallback (TDD 5.3)
      attendanceRule: { type: Number, default: 75 },
    },
  },
  { timestamps: true },
);

export type CollegeDoc = InferSchemaType<typeof CollegeSchema>;
export const College = defineModel("College", CollegeSchema);
