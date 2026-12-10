import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

const RegulationSchema = new Schema(
  {
    universityId: { type: ObjectId, ref: "University", required: true },
    name: { type: String, required: true },
    effectiveFrom: Date,
    creditRules: { type: Schema.Types.Mixed },
  },
  { timestamps: true },
);
RegulationSchema.index({ universityId: 1, name: 1 }, { unique: true });

export type RegulationDoc = InferSchemaType<typeof RegulationSchema>;
export const Regulation = defineModel("Regulation", RegulationSchema);
