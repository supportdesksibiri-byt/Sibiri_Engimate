import { Types } from "mongoose";
import type { z } from "zod";
import { Question, Subject, Topic, Unit } from "#db";
import { badRequest, notFound } from "../../lib/errors";
import type * as s from "./questions.schemas";

type Tags = { unitId?: string; topicId?: string };

/** Unit and topic tags must belong to the question's own subject. */
async function checkTags(subjectId: string, tags: Tags[]) {
  const unitIds = [...new Set(tags.flatMap((t) => t.unitId ?? []))];
  const topicIds = [...new Set(tags.flatMap((t) => t.topicId ?? []))];
  const [units, topics] = await Promise.all([
    Unit.countDocuments({ _id: { $in: unitIds }, subjectId }),
    Topic.find({ _id: { $in: topicIds }, subjectId })
      .select("unitId")
      .lean(),
  ]);
  if (units !== unitIds.length) throw badRequest("A unit does not belong to this subject");
  if (topics.length !== topicIds.length)
    throw badRequest("A topic does not belong to this subject");
  for (const { unitId, topicId } of tags) {
    const topic = topics.find((t) => String(t._id) === topicId);
    if (unitId && topic && String(topic.unitId) !== unitId)
      throw badRequest("A topic does not belong to the chosen unit");
  }
}

const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

async function requireSubject(id: string) {
  if (!(await Subject.exists({ _id: id }))) throw notFound("Subject not found");
}

export const questionsService = {
  /** Adding the same paper twice is safe: questions already stored are skipped. */
  async addPaper({ subjectId, year, session, questions }: z.infer<typeof s.paperSchema>) {
    await requireSubject(subjectId);
    await checkTags(subjectId, questions);
    const result = await Question.bulkWrite(
      questions.map((q) => ({
        updateOne: {
          filter: { subjectId: new Types.ObjectId(subjectId), year, session, text: q.text },
          update: { $setOnInsert: { ...q, subjectId, year, session } },
          upsert: true,
        },
      })),
    );
    return { added: result.upsertedCount, skipped: questions.length - result.upsertedCount };
  },

  async update(id: string, input: z.infer<typeof s.questionUpdateSchema>) {
    const question = await Question.findById(id);
    if (!question) throw notFound("Question not found");
    if (input.unitId || input.topicId) {
      await checkTags(String(question.subjectId), [
        {
          unitId: input.unitId ?? question.unitId?.toString(),
          topicId: input.topicId ?? question.topicId?.toString(),
        },
      ]);
    }
    question.set(input);
    return question.save();
  },

  async remove(id: string) {
    if (!(await Question.findByIdAndDelete(id))) throw notFound("Question not found");
  },

  /** Newest papers first. Students only ever see approved questions. */
  async list(subjectId: string, query: z.infer<typeof s.questionQuerySchema>) {
    await requireSubject(subjectId);
    const { q, page, limit, ...filters } = query;
    const filter = {
      subjectId,
      approved: true,
      ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== undefined)),
      ...(q && { text: { $regex: escapeRegex(q), $options: "i" } }),
    };
    const [items, total] = await Promise.all([
      Question.find(filter)
        .sort({ year: -1, session: 1, number: 1, _id: 1 })
        .collation({ locale: "en", numericOrdering: true })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Question.countDocuments(filter),
    ]);
    return { items, meta: { page, limit, total, pages: Math.ceil(total / limit) } };
  },

  /** The values that actually exist, to fill the filter dropdowns. */
  async filters(subjectId: string) {
    await requireSubject(subjectId);
    const where = { subjectId, approved: true };
    const [years, marks] = await Promise.all([
      Question.distinct("year", where),
      Question.distinct("marks", where),
    ]);
    return {
      years: (years as number[]).sort((a, b) => b - a),
      marks: (marks as number[]).sort((a, b) => a - b),
    };
  },
};
