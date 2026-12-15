import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// A student's year-by-year career plan (F-68). One each; making a new one replaces it.
const CareerPlanSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true, unique: true },
    branch: { type: String, required: true },
    goal: { type: String, default: "" },
    years: [{ _id: false, year: Number, skills: [String], projects: [String], prepare: [String] }],
  },
  { timestamps: true },
);

export type CareerPlanDoc = InferSchemaType<typeof CareerPlanSchema>;
export const CareerPlan = defineModel("CareerPlan", CareerPlanSchema);
