import { z } from "zod";
import { objectIdSchema } from "#shared";

// No `.default()` here: the update schemas are partials, and a default would silently overwrite
// stored values. Defaults live in the Mongoose models.
const text = (max: number) => z.string().trim().min(1).max(max);
const semester = z.number().int().min(1).max(10);

/** An update must change at least one field. */
const updateOf = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  schema.partial().refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const regulationSchema = z.object({
  universityId: objectIdSchema,
  name: text(80),
  effectiveFrom: z.coerce.date().optional(),
});
export const regulationUpdateSchema = updateOf(regulationSchema.omit({ universityId: true }));

export const subjectSchema = z.object({
  regulationId: objectIdSchema,
  code: text(20).toUpperCase(),
  name: text(120),
  semester,
  credits: z.number().min(0).max(20).optional(),
  type: z.enum(["theory", "lab"]).optional(),
  /** one subject can be shared by many branches */
  branchIds: z.array(objectIdSchema).min(1, "Choose at least one branch").max(60),
});
export const subjectUpdateSchema = updateOf(subjectSchema.omit({ regulationId: true }));

export const unitSchema = z.object({
  number: z.number().int().min(1).max(30),
  title: text(160),
  hours: z.number().min(0).max(200).optional(),
});
export const unitUpdateSchema = updateOf(unitSchema);

export const topicSchema = z.object({
  title: text(200),
  order: z.number().int().min(0).max(1000).optional(),
  prerequisiteTopicIds: z.array(objectIdSchema).max(20).optional(),
  /** school-to-college bridge topic (F-14) */
  isBridge: z.boolean().optional(),
});
export const topicUpdateSchema = updateOf(topicSchema);

export const subjectQuerySchema = z.object({
  regulationId: objectIdSchema.optional(),
  branchId: objectIdSchema.optional(),
  semester: z.coerce.number().int().min(1).max(10).optional(),
});
export const regulationQuerySchema = z.object({ universityId: objectIdSchema.optional() });
