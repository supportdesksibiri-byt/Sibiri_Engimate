import { Branch, Question, Regulation, Subject, Topic, TopicProgress, Unit, University } from "#db";
import type { z } from "zod";
import { badRequest, conflict, notFound } from "../../lib/errors";
import type * as s from "./syllabus.schemas";

function found<T>(doc: T, what: string): NonNullable<T> {
  if (!doc) throw notFound(`${what} not found`);
  return doc;
}

async function checkBranches(ids: string[]) {
  const unique = [...new Set(ids)];
  if ((await Branch.countDocuments({ _id: { $in: unique } })) !== unique.length)
    throw badRequest("One of the branches does not exist");
  return unique;
}

async function checkPrerequisites(ids: string[], topicId?: string) {
  const unique = [...new Set(ids)];
  if (topicId && unique.includes(topicId)) throw badRequest("A topic cannot require itself");
  if ((await Topic.countDocuments({ _id: { $in: unique } })) !== unique.length)
    throw badRequest("One of the prerequisite topics does not exist");
  return unique;
}

export const syllabusService = {
  listRegulations(query: z.infer<typeof s.regulationQuerySchema>) {
    return Regulation.find(query.universityId ? { universityId: query.universityId } : {})
      .sort({ name: 1 })
      .lean();
  },

  async createRegulation(input: z.infer<typeof s.regulationSchema>) {
    if (!(await University.exists({ _id: input.universityId })))
      throw badRequest("That university does not exist");
    return Regulation.create(input);
  },

  async updateRegulation(id: string, input: z.infer<typeof s.regulationUpdateSchema>) {
    return found(
      await Regulation.findByIdAndUpdate(id, input, { new: true, runValidators: true }),
      "Regulation",
    );
  },

  async deleteRegulation(id: string) {
    if (await Subject.exists({ regulationId: id }))
      throw conflict("Delete or move this regulation's subjects first");
    found(await Regulation.findByIdAndDelete(id), "Regulation");
  },

  listSubjects(query: z.infer<typeof s.subjectQuerySchema>) {
    const { branchId, ...rest } = query;
    return Subject.find({ ...rest, ...(branchId && { branchIds: branchId }) })
      .sort({ semester: 1, code: 1 })
      .lean();
  },

  /** A subject with its units, each with its topics, in teaching order. */
  async getSubjectTree(id: string) {
    const subject = found(await Subject.findById(id).lean(), "Subject");
    const [units, topics] = await Promise.all([
      Unit.find({ subjectId: id }).sort({ number: 1 }).lean(),
      Topic.find({ subjectId: id }).sort({ order: 1, createdAt: 1 }).lean(),
    ]);
    return {
      ...subject,
      units: units.map((unit) => ({
        ...unit,
        topics: topics.filter((t) => String(t.unitId) === String(unit._id)),
      })),
    };
  },

  async createSubject(input: z.infer<typeof s.subjectSchema>) {
    if (!(await Regulation.exists({ _id: input.regulationId })))
      throw badRequest("That regulation does not exist");
    return Subject.create({ ...input, branchIds: await checkBranches(input.branchIds) });
  },

  async updateSubject(id: string, input: z.infer<typeof s.subjectUpdateSchema>) {
    const changes = {
      ...input,
      ...(input.branchIds && { branchIds: await checkBranches(input.branchIds) }),
    };
    return found(
      await Subject.findByIdAndUpdate(id, changes, { new: true, runValidators: true }),
      "Subject",
    );
  },

  /** Removes the subject with everything under it. Children go first so a retry can finish the job. */
  async deleteSubject(id: string) {
    found(await Subject.exists({ _id: id }), "Subject");
    const topicIds = await Topic.find({ subjectId: id }).distinct("_id");
    await Topic.updateMany(
      { prerequisiteTopicIds: { $in: topicIds } },
      { $pull: { prerequisiteTopicIds: { $in: topicIds } } },
    );
    await TopicProgress.deleteMany({ topicId: { $in: topicIds } });
    await Question.deleteMany({ subjectId: id });
    await Topic.deleteMany({ subjectId: id });
    await Unit.deleteMany({ subjectId: id });
    await Subject.deleteOne({ _id: id });
  },

  async createUnit(subjectId: string, input: z.infer<typeof s.unitSchema>) {
    found(await Subject.exists({ _id: subjectId }), "Subject");
    return Unit.create({ ...input, subjectId });
  },

  async updateUnit(id: string, input: z.infer<typeof s.unitUpdateSchema>) {
    return found(
      await Unit.findByIdAndUpdate(id, input, { new: true, runValidators: true }),
      "Unit",
    );
  },

  async deleteUnit(id: string) {
    found(await Unit.exists({ _id: id }), "Unit");
    const topicIds = await Topic.find({ unitId: id }).distinct("_id");
    await Topic.updateMany(
      { prerequisiteTopicIds: { $in: topicIds } },
      { $pull: { prerequisiteTopicIds: { $in: topicIds } } },
    );
    await TopicProgress.deleteMany({ topicId: { $in: topicIds } });
    await Question.updateMany({ topicId: { $in: topicIds } }, { $unset: { topicId: 1 } });
    await Question.updateMany({ unitId: id }, { $unset: { unitId: 1 } });
    await Topic.deleteMany({ unitId: id });
    await Unit.deleteOne({ _id: id });
  },

  async createTopic(unitId: string, input: z.infer<typeof s.topicSchema>) {
    const unit = found(await Unit.findById(unitId), "Unit");
    if (input.prerequisiteTopicIds) await checkPrerequisites(input.prerequisiteTopicIds);
    return Topic.create({ ...input, unitId, subjectId: unit.subjectId });
  },

  async updateTopic(id: string, input: z.infer<typeof s.topicUpdateSchema>) {
    if (input.prerequisiteTopicIds) await checkPrerequisites(input.prerequisiteTopicIds, id);
    return found(
      await Topic.findByIdAndUpdate(id, input, { new: true, runValidators: true }),
      "Topic",
    );
  },

  async deleteTopic(id: string) {
    found(await Topic.findByIdAndDelete(id), "Topic");
    await TopicProgress.deleteMany({ topicId: id });
    await Question.updateMany({ topicId: id }, { $unset: { topicId: 1 } });
    await Topic.updateMany({ prerequisiteTopicIds: id }, { $pull: { prerequisiteTopicIds: id } });
  },
};
