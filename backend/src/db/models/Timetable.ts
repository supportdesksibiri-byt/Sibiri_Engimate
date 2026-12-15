import { Schema, type InferSchemaType } from "mongoose";
import { defineModel, ObjectId } from "./helpers";

// A student's weekly class timetable. Subjects are free text, so it works before any syllabus
// is loaded and for students whose branch is not in the list.
const TimetableSchema = new Schema(
  {
    userId: { type: ObjectId, ref: "User", required: true, unique: true },
    classes: [
      {
        _id: false,
        /** 1 = Monday ... 7 = Sunday */
        day: { type: Number, required: true, min: 1, max: 7 },
        start: { type: String, required: true },
        end: { type: String, required: true },
        subject: { type: String, required: true },
        room: String,
      },
    ],
  },
  { timestamps: true },
);

export type TimetableDoc = InferSchemaType<typeof TimetableSchema>;
export const Timetable = defineModel("Timetable", TimetableSchema);
