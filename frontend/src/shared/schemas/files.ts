import { z } from "zod";
import { UPLOAD_POLICIES } from "../constants/limits";

export const uploadUrlSchema = z
  .object({
    purpose: z.enum(["document", "image", "audio"]),
    mime: z.string().max(100),
    size: z.number().int().positive(),
    filename: z.string().trim().max(200).optional(),
  })
  .superRefine((v, ctx) => {
    const policy = UPLOAD_POLICIES[v.purpose];
    if (!(policy.mime as readonly string[]).includes(v.mime))
      ctx.addIssue({ code: "custom", path: ["mime"], message: "File type not allowed" });
    if (v.size > policy.maxBytes)
      ctx.addIssue({ code: "custom", path: ["size"], message: "File too large" });
  });
export type UploadUrlInput = z.infer<typeof uploadUrlSchema>;
