import { z } from "zod";
import { LANGUAGES, type Role } from "../constants/roles";
import { objectIdSchema } from "./common";

export const onboardingSchema = z.object({
  universityId: objectIdSchema,
  branchId: objectIdSchema,
  collegeId: objectIdSchema.optional(),
  semester: z.number().int().min(1).max(10),
  language: z.enum(LANGUAGES).default("en"),
  careerInterest: z.string().trim().max(80).optional(),
});
export type OnboardingInput = z.infer<typeof onboardingSchema>;

export type PublicUser = {
  id: string;
  name: string;
  email: string;
  role: Role;
  isVerified: boolean;
  collegeId?: string;
  universityId?: string;
  branchId?: string;
  semester?: number;
  language: "en" | "bn" | "hi";
  onboardingDone: boolean;
};
