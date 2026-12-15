import { z } from "zod";
import { objectIdSchema } from "#shared";

const year = z.number().int().min(2000).max(2100);
const session = z.enum(["odd", "even"]);

const questionFields = z.object({
  unitId: objectIdSchema.optional(),
  topicId: objectIdSchema.optional(),
  text: z.string().trim().min(5, "Type the question").max(4000),
  marks: z.number().int().min(1).max(100),
  /** as printed on the paper, e.g. "3(b)" */
  number: z.string().trim().max(12).optional(),
});

/** A whole question paper typed in at once. */
export const paperSchema = z.object({
  subjectId: objectIdSchema,
  year,
  session,
  questions: z.array(questionFields).min(1, "Add at least one question").max(100),
});

export const questionUpdateSchema = questionFields
  .extend({ year, session })
  .partial()
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const questionQuerySchema = z.object({
  year: z.coerce.number().int().optional(),
  session: session.optional(),
  unitId: objectIdSchema.optional(),
  topicId: objectIdSchema.optional(),
  marks: z.coerce.number().int().optional(),
  /** words to look for in the question */
  q: z.string().trim().min(2).max(100).optional(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
