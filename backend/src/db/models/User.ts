import { Schema, type InferSchemaType } from "mongoose";
import { LANGUAGES, ROLES } from "#shared";
import { defineModel, ObjectId } from "./helpers";
import { softDeletePlugin } from "../plugins/softDelete";

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: {
      type: String,
      select: false,
      required(this: { googleSubject?: string }) {
        return !this.googleSubject;
      },
    },
    passwordVersion: { type: Number, default: 0 },
    googleSubject: { type: String, unique: true, sparse: true },
    role: { type: String, enum: ROLES, default: "student" },
    roleApproved: { type: Boolean, default: true }, // false for teacher/mentor until college admin approves
    isVerified: { type: Boolean, default: false },
    consentAt: { type: Date },
    collegeId: { type: ObjectId, ref: "College", index: true },
    universityId: { type: ObjectId, ref: "University" },
    branchId: { type: ObjectId, ref: "Branch" },
    semester: { type: Number, min: 1, max: 10 },
    /** typed by the student when the list does not have theirs */
    branchOther: { type: String, trim: true, maxlength: 80 },
    semesterOther: { type: String, trim: true, maxlength: 40 },
    teacherProfile: {
      institution: { type: String, trim: true, maxlength: 120 },
      department: { type: String, trim: true, maxlength: 80 },
    },
    year: { type: Number, min: 1, max: 4 },
    language: { type: String, enum: LANGUAGES, default: "en" },
    avatarFileId: { type: ObjectId, ref: "File" },
    profile: {
      phone: String,
      about: { type: String, maxlength: 500 },
      skills: [String],
      links: { github: String, linkedin: String, portfolio: String },
    },
    onboarding: { done: { type: Boolean, default: false }, step: { type: Number, default: 0 } },
    lastLoginAt: Date,
    /** set by the platform admin; a blocked user cannot sign in */
    blockedAt: Date,
    blockedReason: { type: String, maxlength: 300 },
  },
  { timestamps: true },
);
UserSchema.plugin(softDeletePlugin);
UserSchema.index({ collegeId: 1, role: 1 });
UserSchema.index({ branchId: 1, semester: 1 });
// cleanup cron: unverified users older than 24h
UserSchema.index({ isVerified: 1, createdAt: 1 });

export type UserDoc = InferSchemaType<typeof UserSchema>;
export const User = defineModel("User", UserSchema);
