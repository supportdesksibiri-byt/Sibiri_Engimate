import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

const FileSchema = new Schema(
  {
    ownerId: { type: ObjectId, ref: "User", required: true, index: true },
    collegeId: { type: ObjectId, ref: "College", index: true },
    bucket: { type: String, required: true },
    key: { type: String, required: true },
    mime: { type: String, required: true },
    size: { type: Number, required: true },
    sha256: String,
    scanStatus: { type: String, enum: ["pending", "clean", "blocked"], default: "pending" },
    uploaded: { type: Boolean, default: false },
    purpose: { type: String, enum: ["document", "image", "audio"], required: true },
    filename: String,
  },
  { timestamps: true },
);
FileSchema.index({ bucket: 1, key: 1 }, { unique: true });
FileSchema.index({ sha256: 1 });

export type FileDoc = InferSchemaType<typeof FileSchema>;
export const FileModel = defineModel("File", FileSchema);
