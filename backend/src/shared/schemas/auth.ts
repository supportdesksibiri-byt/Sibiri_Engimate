import { z } from "zod";
import { BRANCHES, type BranchCode } from "../constants/branches";
import { AUTH_LIMITS } from "../constants/limits";

const email = z.string().trim().toLowerCase().email().max(254);
const utf8 = new TextEncoder();
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .regex(/[A-Za-z]/, "Include a letter")
  .regex(/\d/, "Include a number")
  // bcrypt processes up to 72 bytes of a UTF-8 password.
  .refine(
    (value) => utf8.encode(value).byteLength <= 72,
    "Use a shorter password (maximum 72 UTF-8 bytes)",
  );
const otp = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${AUTH_LIMITS.otpLength}}$`), "Enter the 6-digit code");

const captchaFields = {
  /** Google reCAPTCHA v2 response token */
  captchaToken: z.string().min(1, "Tick “I’m not a robot”").max(4000),
};

const branchCodes = BRANCHES.map((b) => b.code) as [BranchCode, ...BranchCode[]];

/** Name, email and password rules shared by sign-up and the create-admin script. */
export const accountSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(80),
  email,
  password,
});

/** Dropdown value for a branch or semester that is not in the list. */
export const OTHER = "other";

export const googleRegisterSchema = z
  .object({
    name: accountSchema.shape.name,
    consent: z.literal(true, { message: "Consent is required (DPDP Act)" }),
    role: z.literal("student").default("student"),
    branch: z.enum([...branchCodes, OTHER], { message: "Choose your branch" }),
    branchOther: z.string().trim().max(80).optional(),
    semester: z.union([z.literal(OTHER), z.coerce.number().int().min(1).max(8)], {
      message: "Choose your semester",
    }),
    semesterOther: z.string().trim().max(40).optional(),
  })
  // `when` keeps these messages visible while other fields are still invalid.
  .refine((v) => v?.branch !== OTHER || (v.branchOther?.length ?? 0) >= 2, {
    path: ["branchOther"],
    message: "Type your branch or stream",
    when: () => true,
  })
  .refine((v) => v?.semester !== OTHER || Boolean(v.semesterOther), {
    path: ["semesterOther"],
    message: "Type your semester details",
    when: () => true,
  });

export const registerSchema = googleRegisterSchema.safeExtend({
  email,
  password,
  ...captchaFields,
});

export type RegistrationRole = RegisterInput["role"];
export const verifyOtpSchema = z.object({ email, code: otp });
export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password").max(128),
  ...captchaFields,
});
export const forgotSchema = z.object({ email });
export const verifyResetSchema = z.object({ email, code: otp });
export const resetPasswordSchema = z.object({ resetToken: z.string().min(20).max(2048), password });

export type RegisterInput = z.infer<typeof registerSchema>;
export type GoogleRegisterInput = z.infer<typeof googleRegisterSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotInput = z.infer<typeof forgotSchema>;
export type VerifyResetInput = z.infer<typeof verifyResetSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
