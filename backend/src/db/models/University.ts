import { Schema, type InferSchemaType } from "mongoose";
import { defineModel } from "./helpers";

const UniversitySchema = new Schema(
  {
    name: { type: String, required: true },
    code: { type: String, required: true, unique: true, uppercase: true },
    state: String,
    gradingRules: { type: Schema.Types.Mixed },
    attendanceRule: { type: Number, default: 75 },
    ordinanceNotes: String,
  },
  { timestamps: true },
);

export type UniversityDoc = InferSchemaType<typeof UniversitySchema>;
export const University = defineModel("University", UniversitySchema);
