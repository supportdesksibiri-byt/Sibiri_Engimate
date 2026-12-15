import { z } from "zod";
import { LANGUAGES, type Role } from "../constants/roles";
import { accountSchema } from "./auth";
import { objectIdSchema } from "./common";

const optionalLink = z
  .string()
  .trim()
  .max(240)
  .refine((v) => !v || /^https?:\/\/.+/i.test(v), "Use a valid http:// or https:// link");

export const studentDetailsFields = {
  phone: z.string().trim().max(24).optional(),
  about: z.string().trim().max(500).optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  links: z
    .object({
      github: optionalLink.optional(),
      linkedin: optionalLink.optional(),
      portfolio: optionalLink.optional(),
    })
    .optional(),
};

export const onboardingSchema = z.object({
  name: accountSchema.shape.name.optional(),
  universityId: objectIdSchema,
  branchId: objectIdSchema,
  branchOther: z.string().trim().max(80).optional(),
  collegeId: objectIdSchema.optional(),
  semester: z.number().int().min(1).max(10),
  semesterOther: z.string().trim().max(40).optional(),
  language: z.enum(LANGUAGES).default("en"),
  careerInterest: z.string().trim().max(80).optional(),
  ...studentDetailsFields,
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export const profileSchema = z.object({
  name: accountSchema.shape.name,
  language: z.enum(LANGUAGES),
  ...studentDetailsFields,
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(128),
    password: accountSchema.shape.password,
  })
  .refine((v) => v.password !== v.currentPassword, {
    path: ["password"],
    message: "Choose a password you are not using now",
  });
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;

export type StudentProfileInfo = {
  phone?: string;
  about?: string;
  skills?: string[];
  links?: { github?: string; linkedin?: string; portfolio?: string };
};

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  isVerified: boolean;
  collegeId?: string;
  universityId?: string;
  branchId?: string;
  branchOther?: string;
  semester?: number;
  semesterOther?: string;
  language: "en" | "bn" | "hi";
  onboardingDone: boolean;
  profile?: StudentProfileInfo;
};
